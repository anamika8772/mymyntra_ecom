import secrets
from decimal import Decimal

import stripe
from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import (
    Cart,
    CartItem,
    Category,
    Order,
    OrderItem,
    PaymentTransaction,
    Product,
    ProductVariant,
)
from .serializers import CategorySerializer, OrderSerializer, ProductSerializer

User = get_user_model()
FREE_SHIPPING_THRESHOLD = Decimal("450.00")
STANDARD_SHIPPING_FEE = Decimal("28.00")


def serialize_user(user) -> dict:
    return {
        "id": user.id,
        "name": user.first_name or user.username,
        "email": user.email,
    }


def serialize_cart(cart: Cart) -> dict:
    items_payload = []
    subtotal = Decimal("0.00")
    item_count = 0

    for item in cart.items.select_related("product", "variant").all():
        unit_price = max(Decimal("0.00"), item.product.price + item.variant.price_delta)
        line_total = unit_price * item.quantity
        subtotal += line_total
        item_count += item.quantity
        items_payload.append(
            {
                "id": item.id,
                "product_id": item.product_id,
                "product_slug": item.product.slug,
                "product_name": item.product.name,
                "variant_id": item.variant_id,
                "variant_name": item.variant.name,
                "sku": item.variant.sku,
                "image_url": item.product.image_url,
                "unit_price": float(unit_price),
                "quantity": item.quantity,
                "line_total": float(line_total),
            }
        )

    shipping_fee = (
        Decimal("0.00")
        if (not items_payload or subtotal >= FREE_SHIPPING_THRESHOLD)
        else STANDARD_SHIPPING_FEE
    )
    total = subtotal + shipping_fee

    return {
        "user_id": cart.user_id,
        "items": items_payload,
        "item_count": item_count,
        "subtotal": float(subtotal),
        "shipping_fee": float(shipping_fee),
        "free_shipping_threshold": float(FREE_SHIPPING_THRESHOLD),
        "total": float(total),
    }


class RegisterView(APIView):
    def post(self, request):
        name = str(request.data.get("name", "")).strip()
        email = str(request.data.get("email", "")).strip().lower()
        password = str(request.data.get("password", ""))

        if len(name) < 2:
            return Response({"detail": "Please enter your full name."}, status=status.HTTP_400_BAD_REQUEST)
        if "@" not in email:
            return Response({"detail": "Please enter a valid email address."}, status=status.HTTP_400_BAD_REQUEST)
        if len(password) < 6:
            return Response({"detail": "Password must be at least 6 characters."}, status=status.HTTP_400_BAD_REQUEST)
        if User.objects.filter(email__iexact=email).exists():
            return Response(
                {"detail": "An account with this email already exists. Please sign in."},
                status=status.HTTP_409_CONFLICT,
            )

        user = User.objects.create_user(
            username=email,
            email=email,
            password=password,
            first_name=name,
        )
        token, _ = Token.objects.get_or_create(user=user)
        return Response({"user": serialize_user(user), "token": token.key}, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    def post(self, request):
        email = str(request.data.get("email", "")).strip().lower()
        password = str(request.data.get("password", ""))
        user = authenticate(username=email, password=password)
        if not user:
            return Response({"detail": "Invalid email or password."}, status=status.HTTP_401_UNAUTHORIZED)

        token, _ = Token.objects.get_or_create(user=user)
        return Response({"user": serialize_user(user), "token": token.key}, status=status.HTTP_200_OK)


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response({"user": serialize_user(request.user)})


class CategoryListView(APIView):
    def get(self, request):
        categories = Category.objects.prefetch_related("products").all()
        return Response(CategorySerializer(categories, many=True).data)


class ProductListView(APIView):
    def get(self, request):
        queryset = Product.objects.select_related("category").prefetch_related("variants").all()
        category = request.query_params.get("category")
        search = request.query_params.get("search")
        ordering = request.query_params.get("ordering")

        if category and category != "all":
            queryset = queryset.filter(category__slug__iexact=category.strip())
        if search:
            q = search.strip()
            queryset = queryset.filter(
                Q(name__icontains=q)
                | Q(short_description__icontains=q)
                | Q(material__icontains=q)
                | Q(sku__icontains=q)
            )
        if ordering == "price":
            queryset = queryset.order_by("price", "id")
        elif ordering == "-price":
            queryset = queryset.order_by("-price", "id")
        else:
            queryset = queryset.order_by("-featured", "id")

        return Response(ProductSerializer(queryset, many=True).data)


class ProductDetailView(APIView):
    def get(self, request, slug: str):
        product = get_object_or_404(
            Product.objects.select_related("category").prefetch_related("variants"),
            slug=slug,
        )
        return Response(ProductSerializer(product).data)


class CartView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        return Response(serialize_cart(cart))

    def post(self, request):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        product = get_object_or_404(Product, id=request.data.get("product_id"))
        variant_id = request.data.get("variant_id")
        if variant_id:
            variant = get_object_or_404(ProductVariant, id=variant_id, product=product)
        else:
            variant = product.variants.first()
            if not variant:
                return Response({"detail": "No variants available."}, status=status.HTTP_400_BAD_REQUEST)

        qty = max(1, min(20, int(request.data.get("quantity", 1))))
        if variant.stock_quantity < 1:
            return Response({"detail": "This option is out of stock."}, status=status.HTTP_400_BAD_REQUEST)

        item, created = CartItem.objects.get_or_create(
            cart=cart,
            product=product,
            variant=variant,
            defaults={"quantity": min(variant.stock_quantity, qty)},
        )
        if not created:
            item.quantity = min(variant.stock_quantity, item.quantity + qty)
            item.save()

        return Response(serialize_cart(cart))


class CartItemDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, item_id: int):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        item = get_object_or_404(CartItem, id=item_id, cart=cart)
        qty = int(request.data.get("quantity", 1))
        if qty <= 0:
            item.delete()
        else:
            item.quantity = min(max(1, item.variant.stock_quantity), qty)
            item.save()
        return Response(serialize_cart(cart))

    def delete(self, request, item_id: int):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        CartItem.objects.filter(id=item_id, cart=cart).delete()
        return Response(serialize_cart(cart))


class PaymentIntentCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        cart_summary = serialize_cart(cart)
        if not cart_summary["items"]:
            return Response({"detail": "Your shopping bag is empty."}, status=status.HTTP_400_BAD_REQUEST)

        payment_method = str(request.data.get("payment_method", "CARD")).upper()
        total_decimal = Decimal(str(cart_summary["total"]))
        amount_cents = int(total_decimal * 100)

        intent_id = f"pi_sandbox_{secrets.token_hex(10)}"
        client_secret = f"{intent_id}_secret_{secrets.token_hex(8)}"
        gateway = "COD" if payment_method == "COD" else "SANDBOX"
        mode = "sandbox"
        note = "Encrypted Payment Gateway (Sandbox Mode) ready for authorization."

        if payment_method == "CARD" and settings.STRIPE_SECRET_KEY:
            stripe.api_key = settings.STRIPE_SECRET_KEY
            stripe_intent = stripe.PaymentIntent.create(
                amount=amount_cents,
                currency="usd",
                automatic_payment_methods={"enabled": True},
                metadata={"user_id": str(request.user.id)},
            )
            intent_id = stripe_intent.id
            client_secret = stripe_intent.client_secret
            gateway = "STRIPE"
            mode = "live"
            note = "Live Stripe PaymentIntent created on Django server."

        tx = PaymentTransaction.objects.create(
            user=request.user,
            intent_id=intent_id,
            gateway=gateway,
            amount=total_decimal,
            currency="USD",
            client_secret=client_secret,
            status="REQUIRES_PAYMENT",
        )

        return Response(
            {
                "intent_id": tx.intent_id,
                "gateway": tx.gateway,
                "mode": mode,
                "amount": float(tx.amount),
                "currency": tx.currency,
                "client_secret": tx.client_secret,
                "publishable_note": note,
            },
            status=status.HTTP_201_CREATED,
        )


class PaymentConfirmView(APIView):
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        items = list(cart.items.select_related("product", "variant").select_for_update())
        if not items:
            return Response({"detail": "Your shopping bag is empty."}, status=status.HTTP_400_BAD_REQUEST)

        intent_id = str(request.data.get("intent_id", "")).strip()
        tx = get_object_or_404(PaymentTransaction, intent_id=intent_id, user=request.user)
        if tx.status != "REQUIRES_PAYMENT":
            return Response({"detail": "Payment session already processed."}, status=status.HTTP_400_BAD_REQUEST)

        required = ["customer_name", "email", "phone", "address", "city", "postal_code"]
        for field in required:
            if not str(request.data.get(field, "")).strip():
                return Response({"detail": f"Valid {field} is required."}, status=status.HTTP_400_BAD_REQUEST)

        method = str(request.data.get("payment_method", "CARD")).upper()
        if method not in {"CARD", "UPI", "COD"}:
            method = "CARD"

        if method == "CARD":
            last4 = "".join(c for c in str(request.data.get("card_last4", "")) if c.isdigit())[-4:]
            if len(last4) != 4:
                return Response({"detail": "Valid card digits required."}, status=status.HTTP_400_BAD_REQUEST)
            brand = str(request.data.get("card_brand", "Card")).strip() or "Card"
            payment_summary = f"{brand} •••• {last4} ({tx.gateway} Authorized)"
            payment_status = "PAID"
            tx_ref = f"TXN-{tx.gateway}-{secrets.token_hex(4).upper()}"
        elif method == "UPI":
            upi_id = str(request.data.get("upi_id", "")).strip()
            if "@" not in upi_id:
                return Response({"detail": "Valid UPI ID required."}, status=status.HTTP_400_BAD_REQUEST)
            payment_summary = f"UPI ({upi_id}) · Instant Verified"
            payment_status = "PAID"
            tx_ref = f"TXN-UPI-{secrets.token_hex(4).upper()}"
        else:
            payment_summary = "Cash on Delivery (Pay Courier)"
            payment_status = "COD_PENDING"
            tx_ref = f"COD-{secrets.token_hex(4).upper()}"

        tx.status = payment_status
        tx.transaction_reference = tx_ref
        tx.save()

        cart_summary = serialize_cart(cart)
        order_number = f"ORD-{1042 + Order.objects.count() + 1}"

        order = Order.objects.create(
            user=request.user,
            order_number=order_number,
            status="CONFIRMED",
            status_label=f"Order #{order_number} Confirmed — Preparing Shipment",
            customer_name=str(request.data["customer_name"]).strip(),
            email=str(request.data["email"]).strip(),
            phone=str(request.data["phone"]).strip(),
            address=str(request.data["address"]).strip(),
            city=str(request.data["city"]).strip(),
            postal_code=str(request.data["postal_code"]).strip(),
            payment_method=method,
            payment_status=payment_status,
            transaction_id=tx_ref,
            payment_summary=payment_summary,
            subtotal=Decimal(str(cart_summary["subtotal"])),
            shipping_fee=Decimal(str(cart_summary["shipping_fee"])),
            total=Decimal(str(cart_summary["total"])),
            estimated_dispatch="Dispatches within 24 hours via insured express carrier",
        )

        for item in items:
            unit_price = max(Decimal("0.00"), item.product.price + item.variant.price_delta)
            OrderItem.objects.create(
                order=order,
                product_name=item.product.name,
                variant_name=item.variant.name,
                sku=item.variant.sku,
                unit_price=unit_price,
                quantity=item.quantity,
                line_total=unit_price * item.quantity,
            )
            item.variant.stock_quantity = max(0, item.variant.stock_quantity - item.quantity)
            item.variant.save()

        cart.items.all().delete()
        return Response(OrderSerializer(order).data, status=status.HTTP_201_CREATED)


@method_decorator(csrf_exempt, name="dispatch")
class StripeWebhookView(APIView):
    def post(self, request):
        if not settings.STRIPE_WEBHOOK_SECRET:
            return Response({"detail": "Webhook secret not configured."}, status=status.HTTP_400_BAD_REQUEST)
        sig_header = request.headers.get("Stripe-Signature", "")
        try:
            event = stripe.Webhook.construct_event(request.body, sig_header, settings.STRIPE_WEBHOOK_SECRET)
        except Exception:
            return Response({"detail": "Invalid signature."}, status=status.HTTP_400_BAD_REQUEST)

        if event["type"] == "payment_intent.succeeded":
            pi_id = event["data"]["object"]["id"]
            PaymentTransaction.objects.filter(intent_id=pi_id).update(status="PAID")
        return Response({"received": True})


class UserOrderListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        orders = Order.objects.filter(user=request.user).prefetch_related("items")
        return Response(OrderSerializer(orders, many=True).data)


class OrderDetailView(APIView):
    def get(self, request, order_number: str):
        clean_num = order_number.strip().upper().lstrip("#")
        order = get_object_or_404(Order.objects.prefetch_related("items"), order_number__iexact=clean_num)
        return Response(OrderSerializer(order).data)

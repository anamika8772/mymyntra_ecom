from django.conf import settings
from django.db import models


class Category(models.Model):
    slug = models.SlugField(unique=True)
    name = models.CharField(max_length=120)
    description = models.TextField(blank=True)

    class Meta:
        verbose_name_plural = "categories"
        ordering = ["id"]

    def __str__(self) -> str:
        return self.name


class Product(models.Model):
    category = models.ForeignKey(Category, related_name="products", on_delete=models.PROTECT)
    slug = models.SlugField(unique=True)
    sku = models.CharField(max_length=40, unique=True)
    name = models.CharField(max_length=180)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    short_description = models.CharField(max_length=280)
    description = models.TextField()
    image_url = models.CharField(max_length=300)
    material = models.CharField(max_length=200)
    dimensions = models.CharField(max_length=180)
    origin = models.CharField(max_length=120)
    lead_time = models.CharField(max_length=120, default="Ships in 24 hours")
    availability_label = models.CharField(max_length=60, default="In Stock")
    in_stock = models.BooleanField(default=True)
    featured = models.BooleanField(default=False)

    class Meta:
        ordering = ["-featured", "id"]

    def __str__(self) -> str:
        return self.name


class ProductVariant(models.Model):
    product = models.ForeignKey(Product, related_name="variants", on_delete=models.CASCADE)
    sku = models.CharField(max_length=60, unique=True)
    name = models.CharField(max_length=140)
    finish_hex = models.CharField(max_length=12, default="#141518")
    price_delta = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    stock_quantity = models.PositiveIntegerField(default=10)

    def __str__(self) -> str:
        return f"{self.product.name} - {self.name}"


class Cart(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, related_name="cart", on_delete=models.CASCADE
    )
    updated_at = models.DateTimeField(auto_now=True)


class CartItem(models.Model):
    cart = models.ForeignKey(Cart, related_name="items", on_delete=models.CASCADE)
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    variant = models.ForeignKey(ProductVariant, on_delete=models.CASCADE)
    quantity = models.PositiveIntegerField(default=1)

    class Meta:
        unique_together = ("cart", "product", "variant")


class PaymentTransaction(models.Model):
    GATEWAY_CHOICES = [
        ("STRIPE", "Stripe"),
        ("SANDBOX", "Sandbox Gateway"),
        ("COD", "Cash on Delivery"),
    ]
    STATUS_CHOICES = [
        ("REQUIRES_PAYMENT", "Requires Payment"),
        ("PAID", "Paid"),
        ("COD_PENDING", "COD Pending"),
        ("FAILED", "Failed"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, related_name="payment_transactions", on_delete=models.CASCADE
    )
    intent_id = models.CharField(max_length=120, unique=True)
    gateway = models.CharField(max_length=20, choices=GATEWAY_CHOICES, default="SANDBOX")
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=10, default="USD")
    client_secret = models.CharField(max_length=200)
    status = models.CharField(max_length=24, choices=STATUS_CHOICES, default="REQUIRES_PAYMENT")
    transaction_reference = models.CharField(max_length=120, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)


class Order(models.Model):
    STATUS_CHOICES = [
        ("CONFIRMED", "Confirmed"),
        ("PREPARING", "Preparing"),
        ("DISPATCHED", "Dispatched"),
        ("DELIVERED", "Delivered"),
    ]
    PAYMENT_CHOICES = [
        ("CARD", "Card / Stripe Gateway"),
        ("UPI", "UPI Instant Pay"),
        ("COD", "Cash on Delivery"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, related_name="orders", on_delete=models.SET_NULL, null=True, blank=True
    )
    order_number = models.CharField(max_length=24, unique=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="CONFIRMED")
    status_label = models.CharField(max_length=180)
    customer_name = models.CharField(max_length=160)
    email = models.EmailField()
    phone = models.CharField(max_length=40)
    address = models.CharField(max_length=240)
    city = models.CharField(max_length=100)
    postal_code = models.CharField(max_length=24)
    payment_method = models.CharField(max_length=10, choices=PAYMENT_CHOICES, default="CARD")
    payment_status = models.CharField(max_length=20, default="PAID")
    transaction_id = models.CharField(max_length=120, blank=True)
    payment_summary = models.CharField(max_length=180, blank=True)
    subtotal = models.DecimalField(max_digits=10, decimal_places=2)
    shipping_fee = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total = models.DecimalField(max_digits=10, decimal_places=2)
    estimated_dispatch = models.CharField(max_length=180)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]


class OrderItem(models.Model):
    order = models.ForeignKey(Order, related_name="items", on_delete=models.CASCADE)
    product_name = models.CharField(max_length=180)
    variant_name = models.CharField(max_length=140)
    sku = models.CharField(max_length=60)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    quantity = models.PositiveIntegerField()
    line_total = models.DecimalField(max_digits=10, decimal_places=2)

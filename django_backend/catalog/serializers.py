from rest_framework import serializers
from .models import Category, Order, OrderItem, Product, ProductVariant


class CategorySerializer(serializers.ModelSerializer):
    product_count = serializers.IntegerField(source="products.count", read_only=True)

    class Meta:
        model = Category
        fields = ["id", "slug", "name", "description", "product_count"]


class ProductVariantSerializer(serializers.ModelSerializer):
    price_delta = serializers.FloatField()

    class Meta:
        model = ProductVariant
        fields = ["id", "sku", "name", "finish_hex", "price_delta", "stock_quantity"]


class ProductSerializer(serializers.ModelSerializer):
    category = serializers.CharField(source="category.slug", read_only=True)
    category_name = serializers.CharField(source="category.name", read_only=True)
    price = serializers.FloatField()
    variants = ProductVariantSerializer(many=True, read_only=True)

    class Meta:
        model = Product
        fields = [
            "id",
            "slug",
            "sku",
            "name",
            "category",
            "category_name",
            "price",
            "short_description",
            "description",
            "image_url",
            "material",
            "dimensions",
            "origin",
            "lead_time",
            "availability_label",
            "in_stock",
            "featured",
            "variants",
        ]


class OrderItemSerializer(serializers.ModelSerializer):
    unit_price = serializers.FloatField()
    line_total = serializers.FloatField()

    class Meta:
        model = OrderItem
        fields = ["id", "product_name", "variant_name", "sku", "unit_price", "quantity", "line_total"]


class OrderSerializer(serializers.ModelSerializer):
    subtotal = serializers.FloatField()
    shipping_fee = serializers.FloatField()
    total = serializers.FloatField()
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            "order_number",
            "user_id",
            "status",
            "status_label",
            "customer_name",
            "email",
            "phone",
            "address",
            "city",
            "postal_code",
            "payment_method",
            "payment_status",
            "transaction_id",
            "payment_summary",
            "subtotal",
            "shipping_fee",
            "total",
            "created_at",
            "estimated_dispatch",
            "items",
        ]

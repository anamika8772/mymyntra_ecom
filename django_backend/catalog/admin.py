from django.contrib import admin
from .models import Category, Order, OrderItem, PaymentTransaction, Product, ProductVariant


class ProductVariantInline(admin.TabularInline):
    model = ProductVariant
    extra = 1


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("sku", "name", "category", "price", "in_stock", "featured")
    list_filter = ("category", "in_stock", "featured")
    search_fields = ("name", "sku", "material")
    prepopulated_fields = {"slug": ("name",)}
    inlines = [ProductVariantInline]


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ("product_name", "variant_name", "sku", "unit_price", "quantity", "line_total")


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("order_number", "customer_name", "payment_method", "payment_status", "status", "total", "created_at")
    list_filter = ("status", "payment_method", "payment_status")
    search_fields = ("order_number", "customer_name", "email", "transaction_id")
    inlines = [OrderItemInline]


@admin.register(PaymentTransaction)
class PaymentTransactionAdmin(admin.ModelAdmin):
    list_display = ("intent_id", "user", "gateway", "amount", "status", "transaction_reference", "created_at")
    list_filter = ("gateway", "status")
    search_fields = ("intent_id", "transaction_reference")


admin.site.register(Category)

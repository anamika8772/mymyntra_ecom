from django.urls import path
from .views import (
    CartItemDetailView,
    CartView,
    CategoryListView,
    LoginView,
    MeView,
    OrderDetailView,
    PaymentConfirmView,
    PaymentIntentCreateView,
    ProductDetailView,
    ProductListView,
    RegisterView,
    StripeWebhookView,
    UserOrderListView,
)

urlpatterns = [
    path("auth/register/", RegisterView.as_view(), name="auth-register"),
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/me/", MeView.as_view(), name="auth-me"),
    path("categories/", CategoryListView.as_view(), name="category-list"),
    path("products/", ProductListView.as_view(), name="product-list"),
    path("products/<slug:slug>/", ProductDetailView.as_view(), name="product-detail"),
    path("cart/", CartView.as_view(), name="cart-detail"),
    path("cart/items/<int:item_id>/", CartItemDetailView.as_view(), name="cart-item-detail"),
    path("payments/create-intent/", PaymentIntentCreateView.as_view(), name="payment-intent"),
    path("payments/confirm/", PaymentConfirmView.as_view(), name="payment-confirm"),
    path("payments/webhook/", StripeWebhookView.as_view(), name="stripe-webhook"),
    path("orders/", UserOrderListView.as_view(), name="user-order-list"),
    path("orders/<str:order_number>/", OrderDetailView.as_view(), name="order-detail"),
]

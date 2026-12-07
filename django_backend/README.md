# Atelier Nord — Django REST Backend (Auth + Payment Gateway)

This directory contains the complete Django 5 + Django REST Framework backend matching the React storefront's API contract:

- Authentication: `/api/auth/register/`, `/api/auth/login/`, `/api/auth/me/` (DRF TokenAuthentication)
- Catalog: `/api/categories/`, `/api/products/`, `/api/products/<slug>/`
- Auth-Gated Cart: `/api/cart/`, `/api/cart/items/<id>/`
- Payment Gateway: `/api/payments/create-intent/`, `/api/payments/confirm/`, `/api/payments/webhook/` (Stripe PaymentIntents + Sandbox fallback + UPI + COD)
- Orders: `/api/orders/`, `/api/orders/<order_number>/`

## Local Django Setup

```bash
cd django_backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
export STRIPE_SECRET_KEY=sk_test_...   # Optional; runs in sandbox mode if omitted
export STRIPE_WEBHOOK_SECRET=whsec_... # Optional
python manage.py makemigrations catalog
python manage.py migrate
python manage.py seed_store
python manage.py runserver 8000
```

from django.core.management.base import BaseCommand
from catalog.models import Category, Order, OrderItem, Product, ProductVariant


class Command(BaseCommand):
    help = "Seed Atelier Nord Dresses, Electronics, Living & Objects catalog and sample order"

    def handle(self, *args, **options):
        categories = {
            "dresses": Category.objects.get_or_create(
                slug="dresses",
                defaults={
                    "name": "Dresses",
                    "description": "Architectural draped silk midi silhouettes and structured wool-crepe tailoring.",
                },
            )[0],
            "electronics": Category.objects.get_or_create(
                slug="electronics",
                defaults={
                    "name": "Electronics",
                    "description": "Brushed titanium ANC acoustics, sapphire wearables, and milled Hi-Fi hardware.",
                },
            )[0],
            "living": Category.objects.get_or_create(
                slug="living",
                defaults={
                    "name": "Living & Lighting",
                    "description": "Smoked European oak seating and hand-spun unlacquered brass fixtures.",
                },
            )[0],
            "objects": Category.objects.get_or_create(
                slug="objects",
                defaults={
                    "name": "Objects",
                    "description": "Honed Roman travertine vessels and CNC-machined architectural timepieces.",
                },
            )[0],
        }

        products_data = [
            {
                "slug": "celine-draped-silk-dress",
                "sku": "AN-DRS-01",
                "name": "Celine Draped Silk Midi Dress",
                "category": categories["dresses"],
                "price": 680,
                "short_description": "Bias-cut 22-momme mulberry silk midi dress with hand-pinned architectural waist pleats.",
                "description": "Cut on a true bias from heavyweight 22-momme mulberry silk satin.",
                "image_url": "/src/assets/images/product_silk_dress_1796635125140.jpg",
                "material": "100% 22-Momme Mulberry Silk, Cupro Lining",
                "dimensions": "Sizes XS, S, M, L · Length 124 cm",
                "origin": "Como & Milan, Italy",
                "lead_time": "Ships in 24 hours",
                "availability_label": "In Stock",
                "featured": True,
                "variants": [
                    ("AN-DRS-01-IVR-S", "Champagne Ivory · Size S", "#DFD3BE", 0, 9),
                    ("AN-DRS-01-IVR-M", "Champagne Ivory · Size M", "#DFD3BE", 0, 7),
                    ("AN-DRS-01-OBS-S", "Obsidian Noir · Size S", "#191A1D", 20, 5),
                ],
            },
            {
                "slug": "noir-wool-blazer-dress",
                "sku": "AN-DRS-02",
                "name": "Noir Wool Wrap Blazer Dress",
                "category": categories["dresses"],
                "price": 540,
                "short_description": "Tailored Italian virgin wool-crepe wrap dress anchored with a brushed brass clasp.",
                "description": "Precision-tailored from double-faced Italian virgin wool crepe.",
                "image_url": "/src/assets/images/product_blazer_dress_1796635124659.jpg",
                "material": "100% Virgin Wool Crepe, Solid Brass Hardware",
                "dimensions": "Sizes XS, S, M, L · Length 92 cm",
                "origin": "Antwerp Studio",
                "lead_time": "Ships in 24 hours",
                "availability_label": "In Stock",
                "featured": True,
                "variants": [
                    ("AN-DRS-02-BLK-S", "Midnight Wool · Size S", "#141518", 0, 10),
                    ("AN-DRS-02-BLK-M", "Midnight Wool · Size M", "#141518", 0, 8),
                ],
            },
            {
                "slug": "nord-titanium-anc-headphones",
                "sku": "AN-ELC-03",
                "name": "Nord Titanium ANC Headphones",
                "category": categories["electronics"],
                "price": 490,
                "short_description": "Brushed Grade-5 titanium wireless headphones with 40mm beryllium drivers and adaptive ANC.",
                "description": "Engineered with CNC-milled titanium yokes and lambskin memory-foam cushions.",
                "image_url": "/src/assets/images/product_anc_headphones_1796635125228.jpg",
                "material": "Grade-5 Titanium, Aniline Lambskin",
                "dimensions": "Weight 295 g · 40mm Beryllium Drivers",
                "origin": "Struer, Denmark",
                "lead_time": "Ships in 24 hours",
                "availability_label": "In Stock",
                "featured": True,
                "variants": [
                    ("AN-ELC-03-TIT", "Brushed Titanium / Black Lambskin", "#8C8E94", 0, 14),
                    ("AN-ELC-03-OBS", "Anodized Obsidian / Charcoal", "#1B1D21", 30, 9),
                ],
            },
            {
                "slug": "chronos-sapphire-smartwatch",
                "sku": "AN-ELC-04",
                "name": "Chronos Sapphire Smartwatch",
                "category": categories["electronics"],
                "price": 620,
                "short_description": "44mm bead-blasted titanium wearable with domed sapphire AMOLED crystal.",
                "description": "Horological case geometry with dual-frequency GPS and continuous biometric telemetry.",
                "image_url": "/src/assets/images/product_smartwatch_gadget_1796635125056.jpg",
                "material": "DLC Titanium Case, Sapphire Crystal",
                "dimensions": "44 x 10.4 mm · 5 ATM",
                "origin": "Zurich & Shenzhen",
                "lead_time": "Ships in 24 hours",
                "availability_label": "In Stock",
                "featured": True,
                "variants": [
                    ("AN-ELC-04-BLK", "DLC Matte Black · 44mm", "#191A1D", 0, 11),
                    ("AN-ELC-04-SLV", "Raw Brushed Titanium · 42mm", "#9DA0A6", -20, 7),
                ],
            },
            {
                "slug": "aura-milled-desktop-speaker",
                "sku": "AN-ELC-05",
                "name": "Aura Milled Speaker & Qi2 Dock",
                "category": categories["electronics"],
                "price": 440,
                "short_description": "Machined solid aluminum wireless studio monitor paired with a 15W Qi2 charging base.",
                "description": "CNC-milled from a single billet of acoustic-grade aluminum.",
                "image_url": "/src/assets/images/product_wireless_speaker_1796635125821.jpg",
                "material": "CNC 6061 Aluminum, Acoustic Textile",
                "dimensions": "18 x 26 x 14 cm · 120W Bi-Amp",
                "origin": "Eindhoven, Netherlands",
                "lead_time": "Limited Run",
                "availability_label": "Limited Run",
                "featured": True,
                "variants": [
                    ("AN-ELC-05-GRY", "Space Gray Anodized + Qi2 Base", "#575A61", 0, 6),
                    ("AN-ELC-05-BLK", "Stealth Obsidian + Qi2 Base", "#16171A", 25, 5),
                ],
            },
            {
                "slug": "soren-lounge-chair",
                "sku": "AN-LIV-06",
                "name": "Soren Lounge Chair",
                "category": categories["living"],
                "price": 1480,
                "short_description": "Mortise-and-tenon smoked European oak frame upholstered in natural Belgian bouclé.",
                "description": "Constructed from kiln-dried European oak joined with exposed mortise-and-tenon rails.",
                "image_url": "/src/assets/images/product_lounge_chair_1796631316623.jpg",
                "material": "Smoked European Oak, Belgian Bouclé",
                "dimensions": "74 x 81 x 71 cm",
                "origin": "Aarhus, Denmark",
                "lead_time": "Ships in 48 hours",
                "availability_label": "In Stock",
                "featured": False,
                "variants": [
                    ("AN-LIV-06-SMK", "Smoked Oak / Chalk Bouclé", "#4A3A2C", 0, 8),
                    ("AN-LIV-06-ASH", "Natural Ash / Oat Linen", "#C9B99F", -80, 5),
                ],
            },
            {
                "slug": "aurelia-dome-pendant",
                "sku": "AN-LIV-07",
                "name": "Aurelia Dome Pendant",
                "category": categories["living"],
                "price": 640,
                "short_description": "Hand-spun brushed brass shade paired with a carved Spanish alabaster diffuser.",
                "description": "Turned on a metal-spinning lathe from solid 2mm brass sheet.",
                "image_url": "/src/assets/images/product_brass_pendant_1796631316604.jpg",
                "material": "Unlacquered Brushed Brass, Alabaster",
                "dimensions": "42 x 28 cm",
                "origin": "Milan, Italy",
                "lead_time": "Ships in 48 hours",
                "availability_label": "In Stock",
                "featured": False,
                "variants": [
                    ("AN-LIV-07-BRS", "Brushed Brass / Warm Alabaster", "#C9A96E", 0, 14),
                ],
            },
            {
                "slug": "tivoli-travertine-pair",
                "sku": "AN-OBJ-08",
                "name": "Tivoli Travertine Pair",
                "category": categories["objects"],
                "price": 390,
                "short_description": "Lathe-turned unsealed Roman travertine pedestal bowl and architectural carafe.",
                "description": "Quarried in Tivoli and turned from solid blocks of porous travertine.",
                "image_url": "/src/assets/images/product_travertine_vessel_1796631316220.jpg",
                "material": "Solid Honed Roman Travertine",
                "dimensions": "Bowl 24 x 17 cm · Carafe 13 x 29 cm",
                "origin": "Tivoli, Italy",
                "lead_time": "Limited Run",
                "availability_label": "Limited Run",
                "featured": False,
                "variants": [
                    ("AN-OBJ-08-TRV", "Raw Roman Travertine (Pair)", "#D4C7B4", 0, 6),
                ],
            },
            {
                "slug": "arc-desk-timepiece",
                "sku": "AN-OBJ-09",
                "name": "Arc Desk Timepiece",
                "category": categories["objects"],
                "price": 320,
                "short_description": "CNC-milled anodized aluminum and solid brushed brass silent quartz desk clock.",
                "description": "Precision-machined from 6061 architectural aluminum with a solid brass plinth.",
                "image_url": "/src/assets/images/product_desk_clock_1796631317225.jpg",
                "material": "Anodized Aluminum, Brushed Brass",
                "dimensions": "11.5 x 12.8 x 4.2 cm",
                "origin": "Pforzheim, Germany",
                "lead_time": "Ships in 24 hours",
                "availability_label": "In Stock",
                "featured": False,
                "variants": [
                    ("AN-OBJ-09-BLK", "Matte Obsidian / Brushed Brass", "#1C1C1A", 0, 15),
                ],
            },
        ]

        for pdata in products_data:
            variants = pdata.pop("variants")
            product, _ = Product.objects.update_or_create(slug=pdata["slug"], defaults=pdata)
            for sku, name, finish_hex, price_delta, stock_quantity in variants:
                ProductVariant.objects.update_or_create(
                    sku=sku,
                    defaults={
                        "product": product,
                        "name": name,
                        "finish_hex": finish_hex,
                        "price_delta": price_delta,
                        "stock_quantity": stock_quantity,
                    },
                )

        if not Order.objects.filter(order_number="ORD-1042").exists():
            order = Order.objects.create(
                order_number="ORD-1042",
                status="PREPARING",
                status_label="Order #ORD-1042 Confirmed — Preparing Shipment",
                customer_name="Clara Lindqvist",
                email="clara@studio-lindqvist.dk",
                phone="+45 31 48 92 10",
                address="Bredgade 45, 3. th",
                city="Copenhagen",
                postal_code="1260",
                payment_method="CARD",
                payment_status="PAID",
                transaction_id="TXN-STRIPE-98241A",
                payment_summary="Visa •••• 4242 (Verified)",
                subtotal=1170,
                shipping_fee=0,
                total=1170,
                estimated_dispatch="Dispatches within 24 hours via DHL Express",
            )
            OrderItem.objects.create(
                order=order,
                product_name="Celine Draped Silk Midi Dress",
                variant_name="Champagne Ivory · Size S",
                sku="AN-DRS-01-IVR-S",
                unit_price=680,
                quantity=1,
                line_total=680,
            )
            OrderItem.objects.create(
                order=order,
                product_name="Nord Titanium ANC Headphones",
                variant_name="Brushed Titanium / Black Lambskin",
                sku="AN-ELC-03-TIT",
                unit_price=490,
                quantity=1,
                line_total=490,
            )

        self.stdout.write(self.style.SUCCESS("Seeded Atelier Nord Dresses, Electronics, Living & sample order ORD-1042."))

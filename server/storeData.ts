import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  Cart,
  CartItem,
  Category,
  Order,
  PaymentConfirmPayload,
  PaymentIntentResponse,
  PaymentMethod,
  Product,
  UserAccount,
} from '../src/types/store.ts';

export const FREE_SHIPPING_THRESHOLD = 450;
export const STANDARD_SHIPPING_FEE = 28;

const SCHEMA_VERSION = 2;
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const EPHEMERAL_SIGNING_KEY = crypto.randomBytes(32);

function getSigningKey(): Buffer {
  const envSecret = process.env.SESSION_SECRET;
  if (envSecret && envSecret.trim().length >= 16) {
    return crypto.createHash('sha256').update(envSecret).digest();
  }
  return EPHEMERAL_SIGNING_KEY;
}

interface StoredUser {
  id: number;
  name: string;
  email: string;
  password_salt: string;
  password_hash: string;
  created_at: string;
}

interface StoredCartLine {
  id: number;
  product_id: number;
  variant_id: number;
  quantity: number;
}

interface StoredPaymentIntent {
  intent_id: string;
  user_id: number;
  amount: number;
  currency: string;
  gateway: 'STRIPE' | 'SANDBOX' | 'COD';
  mode: 'live' | 'sandbox';
  client_secret: string;
  status: 'REQUIRES_PAYMENT' | 'PAID' | 'COD_PENDING';
  created_at: string;
}

interface StoreDatabase {
  schema_version: number;
  users: StoredUser[];
  categories: Category[];
  products: Product[];
  carts: Record<string, StoredCartLine[]>;
  payment_intents: StoredPaymentIntent[];
  orders: Order[];
  nextUserId: number;
  nextCartItemId: number;
  nextOrderSeq: number;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_PATH = path.join(DATA_DIR, 'store_db.json');

const SEED_CATEGORIES: Omit<Category, 'product_count'>[] = [
  {
    id: 1,
    slug: 'dresses',
    name: 'Dresses',
    description: 'Architectural draped silk midi silhouettes and structured wool-crepe tailoring.',
  },
  {
    id: 2,
    slug: 'electronics',
    name: 'Electronics',
    description: 'Brushed titanium ANC acoustics, sapphire wearables, and milled Hi-Fi hardware.',
  },
  {
    id: 3,
    slug: 'living',
    name: 'Living & Lighting',
    description: 'Smoked European oak seating and hand-spun unlacquered brass fixtures.',
  },
  {
    id: 4,
    slug: 'objects',
    name: 'Objects',
    description: 'Honed Roman travertine vessels and CNC-machined architectural timepieces.',
  },
];

const SEED_PRODUCTS: Product[] = [
  {
    id: 1,
    slug: 'celine-draped-silk-dress',
    sku: 'AN-DRS-01',
    name: 'Celine Draped Silk Midi Dress',
    category: 'dresses',
    category_name: 'Dresses',
    price: 680,
    short_description: 'Bias-cut 22-momme mulberry silk midi dress with hand-pinned architectural waist pleats.',
    description:
      'Cut on a true bias from heavyweight 22-momme mulberry silk satin with a structured wrap bodice and asymmetric cascading hem. Lined in breathable cupro for effortless evening movement.',
    image_url: '/src/assets/images/product_silk_dress_1796635125140.jpg',
    material: '100% 22-Momme Mulberry Silk, Cupro Lining',
    dimensions: 'Sizes XS, S, M, L · Center back length 124 cm',
    origin: 'Como & Milan, Italy',
    lead_time: 'Ships in 24 hours',
    availability_label: 'In Stock',
    in_stock: true,
    featured: true,
    variants: [
      {
        id: 101,
        sku: 'AN-DRS-01-IVR-S',
        name: 'Champagne Ivory · Size S',
        finish_hex: '#DFD3BE',
        price_delta: 0,
        stock_quantity: 9,
      },
      {
        id: 102,
        sku: 'AN-DRS-01-IVR-M',
        name: 'Champagne Ivory · Size M',
        finish_hex: '#DFD3BE',
        price_delta: 0,
        stock_quantity: 7,
      },
      {
        id: 103,
        sku: 'AN-DRS-01-OBS-S',
        name: 'Obsidian Noir · Size S',
        finish_hex: '#191A1D',
        price_delta: 20,
        stock_quantity: 5,
      },
    ],
  },
  {
    id: 2,
    slug: 'noir-wool-blazer-dress',
    sku: 'AN-DRS-02',
    name: 'Noir Wool Wrap Blazer Dress',
    category: 'dresses',
    category_name: 'Dresses',
    price: 540,
    short_description: 'Tailored Italian virgin wool-crepe wrap dress anchored with a brushed brass clasp.',
    description:
      'Precision-tailored from double-faced Italian virgin wool crepe featuring sharp peak lapels, canvassed shoulders, and a solid brushed-brass waist buckle.',
    image_url: '/src/assets/images/product_blazer_dress_1796635124659.jpg',
    material: '100% Virgin Wool Crepe, Solid Brass Hardware',
    dimensions: 'Sizes XS, S, M, L · Length 92 cm',
    origin: 'Antwerp Studio',
    lead_time: 'Ships in 24 hours',
    availability_label: 'In Stock',
    in_stock: true,
    featured: true,
    variants: [
      {
        id: 201,
        sku: 'AN-DRS-02-BLK-S',
        name: 'Midnight Wool · Size S',
        finish_hex: '#141518',
        price_delta: 0,
        stock_quantity: 10,
      },
      {
        id: 202,
        sku: 'AN-DRS-02-BLK-M',
        name: 'Midnight Wool · Size M',
        finish_hex: '#141518',
        price_delta: 0,
        stock_quantity: 8,
      },
      {
        id: 203,
        sku: 'AN-DRS-02-SLT-M',
        name: 'Charcoal Slate · Size M',
        finish_hex: '#3A3D44',
        price_delta: 0,
        stock_quantity: 6,
      },
    ],
  },
  {
    id: 3,
    slug: 'nord-titanium-anc-headphones',
    sku: 'AN-ELC-03',
    name: 'Nord Titanium ANC Headphones',
    category: 'electronics',
    category_name: 'Electronics',
    price: 490,
    short_description: 'Brushed Grade-5 titanium wireless headphones with 40mm beryllium drivers and adaptive ANC.',
    description:
      'Engineered with CNC-milled titanium yokes, lambskin memory-foam ear cushions, adaptive hybrid noise cancellation, and 44-hour lossless USB-C & Bluetooth 5.4 playback.',
    image_url: '/src/assets/images/product_anc_headphones_1796635125228.jpg',
    material: 'Grade-5 Titanium, Aniline Lambskin, Memory Foam',
    dimensions: 'Weight 295 g · 40mm Beryllium Dynamic Drivers',
    origin: 'Struer, Denmark',
    lead_time: 'Ships in 24 hours',
    availability_label: 'In Stock',
    in_stock: true,
    featured: true,
    variants: [
      {
        id: 301,
        sku: 'AN-ELC-03-TIT',
        name: 'Brushed Titanium / Black Lambskin',
        finish_hex: '#8C8E94',
        price_delta: 0,
        stock_quantity: 14,
      },
      {
        id: 302,
        sku: 'AN-ELC-03-OBS',
        name: 'Anodized Obsidian / Charcoal',
        finish_hex: '#1B1D21',
        price_delta: 30,
        stock_quantity: 9,
      },
    ],
  },
  {
    id: 4,
    slug: 'chronos-sapphire-smartwatch',
    sku: 'AN-ELC-04',
    name: 'Chronos Sapphire Smartwatch',
    category: 'electronics',
    category_name: 'Electronics',
    price: 620,
    short_description: '44mm bead-blasted titanium wearable with domed sapphire AMOLED crystal and 12-day battery.',
    description:
      'Combines horological case geometry with dual-frequency GPS, continuous biometric telemetry, contactless NFC, and a scratch-proof sapphire crystal display.',
    image_url: '/src/assets/images/product_smartwatch_gadget_1796635125056.jpg',
    material: 'DLC Titanium Case, Sapphire Crystal, FKM Strap',
    dimensions: '44 × 10.4 mm · 5 ATM Water Resistance',
    origin: 'Zurich & Shenzhen',
    lead_time: 'Ships in 24 hours',
    availability_label: 'In Stock',
    in_stock: true,
    featured: true,
    variants: [
      {
        id: 401,
        sku: 'AN-ELC-04-BLK',
        name: 'DLC Matte Black · 44mm',
        finish_hex: '#191A1D',
        price_delta: 0,
        stock_quantity: 11,
      },
      {
        id: 402,
        sku: 'AN-ELC-04-SLV',
        name: 'Raw Brushed Titanium · 42mm',
        finish_hex: '#9DA0A6',
        price_delta: -20,
        stock_quantity: 7,
      },
    ],
  },
  {
    id: 5,
    slug: 'aura-milled-desktop-speaker',
    sku: 'AN-ELC-05',
    name: 'Aura Milled Speaker & Qi2 Dock',
    category: 'electronics',
    category_name: 'Electronics',
    price: 440,
    short_description: 'Machined solid aluminum wireless studio monitor paired with a 15W magnetic Qi2 charging base.',
    description:
      'CNC-milled from a single billet of acoustic-grade aluminum to eliminate cabinet resonance. Integrates a bi-amplified ribbon tweeter, Wi-Fi AirPlay 2, and a flush Qi2 wireless charging pad.',
    image_url: '/src/assets/images/product_wireless_speaker_1796635125821.jpg',
    material: 'CNC 6061 Aluminum, Woven Acoustic Textile',
    dimensions: '18 × 26 × 14 cm · 120W Class-D Bi-Amp',
    origin: 'Eindhoven, Netherlands',
    lead_time: 'Limited Run · 6 units left',
    availability_label: 'Limited Run',
    in_stock: true,
    featured: true,
    variants: [
      {
        id: 501,
        sku: 'AN-ELC-05-GRY',
        name: 'Space Gray Anodized + Qi2 Base',
        finish_hex: '#575A61',
        price_delta: 0,
        stock_quantity: 6,
      },
      {
        id: 502,
        sku: 'AN-ELC-05-BLK',
        name: 'Stealth Obsidian + Qi2 Base',
        finish_hex: '#16171A',
        price_delta: 25,
        stock_quantity: 5,
      },
    ],
  },
  {
    id: 6,
    slug: 'soren-lounge-chair',
    sku: 'AN-LIV-06',
    name: 'Soren Lounge Chair',
    category: 'living',
    category_name: 'Living & Lighting',
    price: 1480,
    short_description: 'Mortise-and-tenon smoked European oak frame upholstered in natural Belgian bouclé.',
    description:
      'Constructed from kiln-dried European oak joined with exposed wedged mortise-and-tenon rails and upholstered in heavyweight undyed Belgian wool bouclé.',
    image_url: '/src/assets/images/product_lounge_chair_1796631316623.jpg',
    material: 'Smoked European Oak, Belgian Wool Bouclé',
    dimensions: '74 × 81 × 71 cm · Seat height 37 cm',
    origin: 'Aarhus, Denmark',
    lead_time: 'Ships in 48 hours',
    availability_label: 'In Stock',
    in_stock: true,
    featured: false,
    variants: [
      {
        id: 601,
        sku: 'AN-LIV-06-SMK',
        name: 'Smoked Oak / Chalk Bouclé',
        finish_hex: '#4A3A2C',
        price_delta: 0,
        stock_quantity: 8,
      },
      {
        id: 602,
        sku: 'AN-LIV-06-ASH',
        name: 'Natural Ash / Oat Linen',
        finish_hex: '#C9B99F',
        price_delta: -80,
        stock_quantity: 5,
      },
    ],
  },
  {
    id: 7,
    slug: 'aurelia-dome-pendant',
    sku: 'AN-LIV-07',
    name: 'Aurelia Dome Pendant',
    category: 'living',
    category_name: 'Living & Lighting',
    price: 640,
    short_description: 'Hand-spun brushed brass shade paired with a carved Spanish alabaster diffuser.',
    description:
      'Turned on a traditional metal-spinning lathe from solid 2mm brass sheet and hand-brushed to a satin matte patina with a 2700K Spanish alabaster diffuser.',
    image_url: '/src/assets/images/product_brass_pendant_1796631316604.jpg',
    material: 'Unlacquered Brushed Brass, Spanish Alabaster',
    dimensions: 'Ø 42 × 28 cm · 2.5 m braided cord',
    origin: 'Milan, Italy',
    lead_time: 'Ships in 48 hours',
    availability_label: 'In Stock',
    in_stock: true,
    featured: false,
    variants: [
      {
        id: 701,
        sku: 'AN-LIV-07-BRS',
        name: 'Brushed Brass / Warm Alabaster',
        finish_hex: '#C9A96E',
        price_delta: 0,
        stock_quantity: 14,
      },
      {
        id: 702,
        sku: 'AN-LIV-07-BRZ',
        name: 'Aged Bronze / Warm Alabaster',
        finish_hex: '#574838',
        price_delta: 45,
        stock_quantity: 6,
      },
    ],
  },
  {
    id: 8,
    slug: 'tivoli-travertine-pair',
    sku: 'AN-OBJ-08',
    name: 'Tivoli Travertine Pair',
    category: 'objects',
    category_name: 'Objects',
    price: 390,
    short_description: 'Lathe-turned unsealed Roman travertine pedestal bowl and architectural carafe.',
    description:
      'Quarried in Tivoli and turned from solid blocks of porous silver-beige travertine, preserving raw geological stratification.',
    image_url: '/src/assets/images/product_travertine_vessel_1796631316220.jpg',
    material: 'Solid Honed Roman Travertine',
    dimensions: 'Bowl Ø 24 × 17 cm · Carafe Ø 13 × 29 cm',
    origin: 'Tivoli, Italy',
    lead_time: 'Limited Run · 6 pairs left',
    availability_label: 'Limited Run',
    in_stock: true,
    featured: false,
    variants: [
      {
        id: 801,
        sku: 'AN-OBJ-08-TRV',
        name: 'Raw Roman Travertine (Pair)',
        finish_hex: '#D4C7B4',
        price_delta: 0,
        stock_quantity: 6,
      },
      {
        id: 802,
        sku: 'AN-OBJ-08-SLV',
        name: 'Silver Veined Travertine (Pair)',
        finish_hex: '#A7A198',
        price_delta: 35,
        stock_quantity: 4,
      },
    ],
  },
  {
    id: 9,
    slug: 'arc-desk-timepiece',
    sku: 'AN-OBJ-09',
    name: 'Arc Desk Timepiece',
    category: 'objects',
    category_name: 'Objects',
    price: 320,
    short_description: 'CNC-milled anodized aluminum and solid brushed brass silent quartz desk clock.',
    description:
      'Precision-machined from 6061 architectural aluminum with a solid brass weighted plinth and anti-reflective mineral glass lens.',
    image_url: '/src/assets/images/product_desk_clock_1796631317225.jpg',
    material: 'Anodized Aluminum, Brushed Brass, Mineral Glass',
    dimensions: '11.5 × 12.8 × 4.2 cm · Weight 940 g',
    origin: 'Pforzheim, Germany',
    lead_time: 'Ships in 24 hours',
    availability_label: 'In Stock',
    in_stock: true,
    featured: false,
    variants: [
      {
        id: 901,
        sku: 'AN-OBJ-09-BLK',
        name: 'Matte Obsidian / Brushed Brass',
        finish_hex: '#1C1C1A',
        price_delta: 0,
        stock_quantity: 15,
      },
      {
        id: 902,
        sku: 'AN-OBJ-09-SLV',
        name: 'Raw Anodized Silver / Brass',
        finish_hex: '#B8B8B2',
        price_delta: 0,
        stock_quantity: 9,
      },
    ],
  },
];

const SEED_ORDERS: Order[] = [
  {
    order_number: 'ORD-1042',
    status: 'PREPARING',
    status_label: 'Order #ORD-1042 Confirmed — Preparing Shipment',
    customer_name: 'Clara Lindqvist',
    email: 'clara@studio-lindqvist.dk',
    phone: '+45 31 48 92 10',
    address: 'Bredgade 45, 3. th',
    city: 'Copenhagen',
    postal_code: '1260',
    payment_method: 'CARD',
    payment_status: 'PAID',
    transaction_id: 'TXN-STRIPE-98241A',
    payment_summary: 'Visa •••• 4242 (Verified)',
    subtotal: 1170,
    shipping_fee: 0,
    total: 1170,
    created_at: '2026-12-06T14:22:00.000Z',
    estimated_dispatch: 'Dispatches within 24 hours via DHL Express',
    items: [
      {
        id: 1,
        product_name: 'Celine Draped Silk Midi Dress',
        variant_name: 'Champagne Ivory · Size S',
        sku: 'AN-DRS-01-IVR-S',
        unit_price: 680,
        quantity: 1,
        line_total: 680,
      },
      {
        id: 2,
        product_name: 'Nord Titanium ANC Headphones',
        variant_name: 'Brushed Titanium / Black Lambskin',
        sku: 'AN-ELC-03-TIT',
        unit_price: 490,
        quantity: 1,
        line_total: 490,
      },
    ],
  },
];

function createSeedDatabase(): StoreDatabase {
  const categories: Category[] = SEED_CATEGORIES.map((cat) => ({
    ...cat,
    product_count: SEED_PRODUCTS.filter((p) => p.category === cat.slug).length,
  }));

  return {
    schema_version: SCHEMA_VERSION,
    users: [],
    categories,
    products: JSON.parse(JSON.stringify(SEED_PRODUCTS)) as Product[],
    carts: {},
    payment_intents: [],
    orders: JSON.parse(JSON.stringify(SEED_ORDERS)) as Order[],
    nextUserId: 1,
    nextCartItemId: 10,
    nextOrderSeq: 1043,
  };
}

function readDb(): StoreDatabase {
  try {
    if (!fs.existsSync(DB_PATH)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const seed = createSeedDatabase();
      fs.writeFileSync(DB_PATH, JSON.stringify(seed, null, 2), 'utf8');
      return seed;
    }
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    const parsed = JSON.parse(raw) as StoreDatabase;
    if (parsed.schema_version !== SCHEMA_VERSION) {
      const upgraded = createSeedDatabase();
      upgraded.users = Array.isArray(parsed.users) ? parsed.users : [];
      fs.writeFileSync(DB_PATH, JSON.stringify(upgraded, null, 2), 'utf8');
      return upgraded;
    }
    return parsed;
  } catch {
    return createSeedDatabase();
  }
}

function writeDb(db: StoreDatabase): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), 'utf8');
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(storedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function issueAccessToken(user: UserAccount): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      name: user.name,
      exp: Date.now() + TOKEN_TTL_MS,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', getSigningKey()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyAccessToken(token: string): UserAccount | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [payloadB64, sigB64] = parts;
    const expectedSig = crypto
      .createHmac('sha256', getSigningKey())
      .update(payloadB64)
      .digest('base64url');

    const sigBuf = Buffer.from(sigB64);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }

    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      sub: number;
      email: string;
      name: string;
      exp: number;
    };
    if (!decoded.sub || Date.now() > decoded.exp) return null;

    const db = readDb();
    const user = db.users.find((u) => u.id === decoded.sub);
    if (!user) return null;

    return { id: user.id, name: user.name, email: user.email };
  } catch {
    return null;
  }
}

export function registerUser(input: {
  name: string;
  email: string;
  password: string;
}): { user?: UserAccount; token?: string; error?: string; status: number } {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const password = input.password;

  if (name.length < 2) {
    return { error: 'Please enter your full name.', status: 400 };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'Please enter a valid email address.', status: 400 };
  }
  if (password.length < 6) {
    return { error: 'Password must be at least 6 characters.', status: 400 };
  }

  const db = readDb();
  if (db.users.some((u) => u.email === email)) {
    return { error: 'An account with this email already exists. Please sign in.', status: 409 };
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = hashPassword(password, salt);
  const newUser: StoredUser = {
    id: db.nextUserId++,
    name,
    email,
    password_salt: salt,
    password_hash: passwordHash,
    created_at: new Date().toISOString(),
  };

  db.users.push(newUser);
  writeDb(db);

  const account: UserAccount = { id: newUser.id, name: newUser.name, email: newUser.email };
  return { user: account, token: issueAccessToken(account), status: 201 };
}

export function loginUser(input: {
  email: string;
  password: string;
}): { user?: UserAccount; token?: string; error?: string; status: number } {
  const email = input.email.trim().toLowerCase();
  const password = input.password;
  if (!email || !password) {
    return { error: 'Email and password are required.', status: 400 };
  }

  const db = readDb();
  const user = db.users.find((u) => u.email === email);
  if (!user || !verifyPassword(password, user.password_salt, user.password_hash)) {
    return { error: 'Invalid email or password.', status: 401 };
  }

  const account: UserAccount = { id: user.id, name: user.name, email: user.email };
  return { user: account, token: issueAccessToken(account), status: 200 };
}

function hydrateCart(db: StoreDatabase, userId: number): Cart {
  const lines = db.carts[String(userId)] ?? [];
  const items: CartItem[] = [];

  for (const line of lines) {
    const product = db.products.find((p) => p.id === line.product_id);
    if (!product) continue;
    const variant = product.variants.find((v) => v.id === line.variant_id) ?? product.variants[0];
    if (!variant) continue;
    const unit_price = Math.max(0, product.price + variant.price_delta);
    items.push({
      id: line.id,
      product_id: product.id,
      product_slug: product.slug,
      product_name: product.name,
      variant_id: variant.id,
      variant_name: variant.name,
      sku: variant.sku,
      image_url: product.image_url,
      unit_price,
      quantity: line.quantity,
      line_total: unit_price * line.quantity,
    });
  }

  const item_count = items.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = items.reduce((sum, item) => sum + item.line_total, 0);
  const shipping_fee =
    items.length === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;

  return {
    user_id: userId,
    items,
    item_count,
    subtotal,
    shipping_fee,
    free_shipping_threshold: FREE_SHIPPING_THRESHOLD,
    total: subtotal + shipping_fee,
  };
}

export function listCategories(): Category[] {
  const db = readDb();
  return db.categories.map((cat) => ({
    ...cat,
    product_count: db.products.filter((p) => p.category === cat.slug).length,
  }));
}

export function listProducts(params: {
  category?: string;
  search?: string;
  ordering?: string;
}): Product[] {
  const db = readDb();
  let results = [...db.products];

  if (params.category && params.category !== 'all') {
    const cat = params.category.toLowerCase().trim();
    results = results.filter((p) => p.category.toLowerCase() === cat);
  }

  if (params.search && params.search.trim().length > 0) {
    const q = params.search.toLowerCase().trim();
    results = results.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.short_description.toLowerCase().includes(q) ||
        p.material.toLowerCase().includes(q) ||
        p.category_name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
    );
  }

  if (params.ordering === 'price') {
    results.sort((a, b) => a.price - b.price);
  } else if (params.ordering === '-price') {
    results.sort((a, b) => b.price - a.price);
  } else {
    results.sort((a, b) => Number(b.featured) - Number(a.featured) || a.id - b.id);
  }

  return results;
}

export function getProductBySlug(slug: string): Product | null {
  const db = readDb();
  return db.products.find((p) => p.slug === slug) ?? null;
}

export function getCart(userId: number): Cart {
  const db = readDb();
  return hydrateCart(db, userId);
}

export function addToCart(
  userId: number,
  productId: number,
  variantId?: number,
  quantity = 1
): { cart?: Cart; error?: string; status: number } {
  const db = readDb();
  const product = db.products.find((p) => p.id === productId);
  if (!product) {
    return { error: 'Product not found.', status: 404 };
  }

  const variant =
    (variantId ? product.variants.find((v) => v.id === variantId) : product.variants[0]) ?? null;
  if (!variant) {
    return { error: 'Selected finish or size variant not found.', status: 400 };
  }

  const safeQty = Math.max(1, Math.min(20, Math.floor(quantity)));
  if (variant.stock_quantity < 1) {
    return { error: 'This option is currently out of stock.', status: 400 };
  }

  const key = String(userId);
  const currentLines = db.carts[key] ?? [];
  const existing = currentLines.find(
    (line) => line.product_id === product.id && line.variant_id === variant.id
  );

  if (existing) {
    existing.quantity = Math.min(variant.stock_quantity, existing.quantity + safeQty);
  } else {
    currentLines.push({
      id: db.nextCartItemId++,
      product_id: product.id,
      variant_id: variant.id,
      quantity: Math.min(variant.stock_quantity, safeQty),
    });
  }

  db.carts[key] = currentLines;
  writeDb(db);
  return { cart: hydrateCart(db, userId), status: 200 };
}

export function updateCartItem(
  userId: number,
  itemId: number,
  quantity: number
): { cart?: Cart; error?: string; status: number } {
  const db = readDb();
  const key = String(userId);
  const currentLines = db.carts[key] ?? [];
  const idx = currentLines.findIndex((l) => l.id === itemId);
  if (idx === -1) {
    return { error: 'Cart item not found.', status: 404 };
  }

  if (quantity <= 0) {
    currentLines.splice(idx, 1);
  } else {
    const line = currentLines[idx];
    const product = db.products.find((p) => p.id === line.product_id);
    const variant = product?.variants.find((v) => v.id === line.variant_id);
    const maxStock = variant ? Math.max(1, variant.stock_quantity) : 20;
    line.quantity = Math.min(maxStock, Math.floor(quantity));
  }

  db.carts[key] = currentLines;
  writeDb(db);
  return { cart: hydrateCart(db, userId), status: 200 };
}

export function removeCartItem(userId: number, itemId: number): Cart {
  const db = readDb();
  const key = String(userId);
  const currentLines = db.carts[key] ?? [];
  db.carts[key] = currentLines.filter((l) => l.id !== itemId);
  writeDb(db);
  return hydrateCart(db, userId);
}

export async function createPaymentIntent(
  userId: number,
  paymentMethod: PaymentMethod
): Promise<{ intent?: PaymentIntentResponse; error?: string; status: number }> {
  const db = readDb();
  const cart = hydrateCart(db, userId);
  if (cart.items.length === 0) {
    return { error: 'Your shopping bag is empty.', status: 400 };
  }

  const amountCents = Math.round(cart.total * 100);
  const stripeSecret = process.env.STRIPE_SECRET_KEY?.trim();

  let intentId = `pi_sandbox_${crypto.randomBytes(10).toString('hex')}`;
  let clientSecret = `${intentId}_secret_${crypto.randomBytes(8).toString('hex')}`;
  let gateway: 'STRIPE' | 'SANDBOX' | 'COD' = paymentMethod === 'COD' ? 'COD' : 'SANDBOX';
  let mode: 'live' | 'sandbox' = 'sandbox';
  let publishableNote =
    paymentMethod === 'COD'
      ? 'Cash on Delivery verification ready. No upfront charge.'
      : 'Encrypted Payment Gateway (Sandbox Mode) ready for authorization.';

  if (paymentMethod === 'CARD' && stripeSecret) {
    try {
      const formBody = new URLSearchParams({
        amount: String(amountCents),
        currency: 'usd',
        'automatic_payment_methods[enabled]': 'true',
      });
      const stripeRes = await fetch('https://api.stripe.com/v1/payment_intents', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${stripeSecret}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formBody.toString(),
      });
      if (stripeRes.ok) {
        const stripeJson = (await stripeRes.json()) as { id: string; client_secret: string };
        intentId = stripeJson.id;
        clientSecret = stripeJson.client_secret;
        gateway = 'STRIPE';
        mode = 'live';
        publishableNote = 'Live Stripe PaymentIntent created on server.';
      }
    } catch {
      /* Falls back cleanly to sandbox gateway intent when external network is offline */
    }
  }

  const storedIntent: StoredPaymentIntent = {
    intent_id: intentId,
    user_id: userId,
    amount: cart.total,
    currency: 'USD',
    gateway,
    mode,
    client_secret: clientSecret,
    status: 'REQUIRES_PAYMENT',
    created_at: new Date().toISOString(),
  };

  db.payment_intents = db.payment_intents.filter((i) => i.user_id !== userId || i.status !== 'REQUIRES_PAYMENT');
  db.payment_intents.push(storedIntent);
  writeDb(db);

  return {
    status: 201,
    intent: {
      intent_id: storedIntent.intent_id,
      gateway: storedIntent.gateway,
      mode: storedIntent.mode,
      amount: storedIntent.amount,
      currency: storedIntent.currency,
      client_secret: storedIntent.client_secret,
      publishable_note: publishableNote,
    },
  };
}

export function confirmPaymentAndCreateOrder(
  userId: number,
  payload: PaymentConfirmPayload
): { order?: Order; error?: string; status: number } {
  const db = readDb();
  const cart = hydrateCart(db, userId);

  if (cart.items.length === 0) {
    return { error: 'Your shopping bag is empty.', status: 400 };
  }

  const intent = db.payment_intents.find(
    (i) => i.intent_id === payload.intent_id && i.user_id === userId
  );
  if (!intent) {
    return { error: 'Payment session expired. Please initiate payment again.', status: 400 };
  }
  if (intent.status !== 'REQUIRES_PAYMENT') {
    return { error: 'This payment session has already been processed.', status: 400 };
  }

  const requiredFields: (keyof PaymentConfirmPayload)[] = [
    'customer_name',
    'email',
    'phone',
    'address',
    'city',
    'postal_code',
  ];
  for (const field of requiredFields) {
    if (!payload[field] || String(payload[field]).trim().length < 2) {
      return { error: `Please provide a valid ${field.replace('_', ' ')}.`, status: 400 };
    }
  }

  const method: PaymentMethod =
    payload.payment_method === 'COD'
      ? 'COD'
      : payload.payment_method === 'UPI'
        ? 'UPI'
        : 'CARD';

  let paymentSummary = 'Cash on Delivery (Pay Courier)';
  let paymentStatus: 'PAID' | 'COD_PENDING' = 'COD_PENDING';
  let transactionId = `COD-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

  if (method === 'CARD') {
    const cleanLast4 = (payload.card_last4 || '').replace(/\D/g, '').slice(-4);
    if (cleanLast4.length !== 4) {
      return { error: 'Please enter valid card details for gateway authorization.', status: 400 };
    }
    const brand = payload.card_brand?.trim() || 'Card';
    paymentSummary = `${brand} •••• ${cleanLast4} (${intent.gateway} Authorized)`;
    paymentStatus = 'PAID';
    transactionId = `TXN-${intent.gateway}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  } else if (method === 'UPI') {
    const upi = (payload.upi_id || '').trim();
    if (!upi.includes('@') || upi.length < 5) {
      return { error: 'Please enter a valid UPI ID (e.g. name@bank).', status: 400 };
    }
    paymentSummary = `UPI (${upi}) · Instant Verified`;
    paymentStatus = 'PAID';
    transactionId = `TXN-UPI-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  }

  intent.status = paymentStatus;
  const orderNumber = `ORD-${db.nextOrderSeq++}`;

  const order: Order = {
    order_number: orderNumber,
    user_id: userId,
    status: 'CONFIRMED',
    status_label: `Order #${orderNumber} Confirmed — Preparing Shipment`,
    customer_name: payload.customer_name.trim(),
    email: payload.email.trim(),
    phone: payload.phone.trim(),
    address: payload.address.trim(),
    city: payload.city.trim(),
    postal_code: payload.postal_code.trim(),
    payment_method: method,
    payment_status: paymentStatus,
    transaction_id: transactionId,
    payment_summary: paymentSummary,
    subtotal: cart.subtotal,
    shipping_fee: cart.shipping_fee,
    total: cart.total,
    created_at: new Date().toISOString(),
    estimated_dispatch:
      method === 'COD'
        ? 'Dispatches within 48 hours · Cash on Delivery verified'
        : 'Dispatches within 24 hours via insured express carrier',
    items: cart.items.map((item, idx) => ({
      id: idx + 1,
      product_name: item.product_name,
      variant_name: item.variant_name,
      sku: item.sku,
      unit_price: item.unit_price,
      quantity: item.quantity,
      line_total: item.line_total,
    })),
  };

  for (const item of cart.items) {
    const product = db.products.find((p) => p.id === item.product_id);
    const variant = product?.variants.find((v) => v.id === item.variant_id);
    if (variant) {
      variant.stock_quantity = Math.max(0, variant.stock_quantity - item.quantity);
    }
    if (product) {
      const totalStock = product.variants.reduce((sum, v) => sum + v.stock_quantity, 0);
      product.in_stock = totalStock > 0;
      product.availability_label =
        totalStock === 0 ? 'Sold Out' : totalStock <= 6 ? 'Limited Run' : 'In Stock';
    }
  }

  db.orders.unshift(order);
  db.carts[String(userId)] = [];
  writeDb(db);

  return { order, status: 201 };
}

export function getUserOrders(userId: number): Order[] {
  const db = readDb();
  return db.orders.filter((o) => o.user_id === userId);
}

export function getOrderByNumber(orderNumber: string): Order | null {
  const db = readDb();
  const normalized = orderNumber.trim().toUpperCase().replace(/^#/, '');
  return db.orders.find((o) => o.order_number.toUpperCase() === normalized) ?? null;
}

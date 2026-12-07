import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  addToCart,
  confirmPaymentAndCreateOrder,
  createPaymentIntent,
  getCart,
  getOrderByNumber,
  getProductBySlug,
  getUserOrders,
  listCategories,
  listProducts,
  loginUser,
  registerUser,
  removeCartItem,
  updateCartItem,
  verifyAccessToken,
} from './server/storeData.ts';
import type { PaymentMethod, UserAccount } from './src/types/store.ts';

const PORT = 3000;

interface AuthenticatedRequest extends express.Request {
  user?: UserAccount;
}

function requireAuth(
  req: AuthenticatedRequest,
  res: express.Response,
  next: express.NextFunction
): void {
  const authHeader = req.header('authorization') || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ detail: 'Please sign in to access your shopping bag and checkout.' });
    return;
  }

  const user = verifyAccessToken(match[1].trim());
  if (!user) {
    res.status(401).json({ detail: 'Your session has expired. Please sign in again.' });
    return;
  }

  req.user = user;
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health/', (_req, res) => {
    res.json({ status: 'ok', service: 'atelier-nord-api' });
  });

  // Authentication endpoints
  app.post('/api/auth/register/', (req, res) => {
    const result = registerUser({
      name: String(req.body?.name ?? ''),
      email: String(req.body?.email ?? ''),
      password: String(req.body?.password ?? ''),
    });
    if (result.error) {
      res.status(result.status).json({ detail: result.error });
      return;
    }
    res.status(result.status).json({ user: result.user, token: result.token });
  });

  app.post('/api/auth/login/', (req, res) => {
    const result = loginUser({
      email: String(req.body?.email ?? ''),
      password: String(req.body?.password ?? ''),
    });
    if (result.error) {
      res.status(result.status).json({ detail: result.error });
      return;
    }
    res.status(result.status).json({ user: result.user, token: result.token });
  });

  app.get('/api/auth/me/', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.user });
  });

  // Public Catalog endpoints
  app.get('/api/categories/', (_req, res) => {
    res.json(listCategories());
  });

  app.get('/api/products/', (req, res) => {
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const ordering = typeof req.query.ordering === 'string' ? req.query.ordering : undefined;
    res.json(listProducts({ category, search, ordering }));
  });

  app.get('/api/products/:slug/', (req, res) => {
    const product = getProductBySlug(req.params.slug);
    if (!product) {
      res.status(404).json({ detail: 'Product not found.' });
      return;
    }
    res.json(product);
  });

  // Auth-gated Cart endpoints
  app.get('/api/cart/', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json(getCart(req.user!.id));
  });

  app.post('/api/cart/', requireAuth, (req: AuthenticatedRequest, res) => {
    const productId = Number(req.body?.product_id);
    const variantId = req.body?.variant_id ? Number(req.body.variant_id) : undefined;
    const quantity = req.body?.quantity ? Number(req.body.quantity) : 1;

    if (!Number.isFinite(productId)) {
      res.status(400).json({ detail: 'Valid product_id is required.' });
      return;
    }

    const result = addToCart(req.user!.id, productId, variantId, quantity);
    if (result.error) {
      res.status(result.status).json({ detail: result.error });
      return;
    }
    res.status(result.status).json(result.cart);
  });

  app.patch('/api/cart/items/:id/', requireAuth, (req: AuthenticatedRequest, res) => {
    const itemId = Number(req.params.id);
    const quantity = Number(req.body?.quantity);
    if (!Number.isFinite(itemId) || !Number.isFinite(quantity)) {
      res.status(400).json({ detail: 'Valid item id and quantity are required.' });
      return;
    }

    const result = updateCartItem(req.user!.id, itemId, quantity);
    if (result.error) {
      res.status(result.status).json({ detail: result.error });
      return;
    }
    res.json(result.cart);
  });

  app.delete('/api/cart/items/:id/', requireAuth, (req: AuthenticatedRequest, res) => {
    const itemId = Number(req.params.id);
    if (!Number.isFinite(itemId)) {
      res.status(400).json({ detail: 'Valid item id is required.' });
      return;
    }
    res.json(removeCartItem(req.user!.id, itemId));
  });

  // Auth-gated Payment Gateway endpoints
  app.post('/api/payments/create-intent/', requireAuth, async (req: AuthenticatedRequest, res) => {
    const rawMethod = String(req.body?.payment_method ?? 'CARD').toUpperCase();
    const method: PaymentMethod =
      rawMethod === 'COD' ? 'COD' : rawMethod === 'UPI' ? 'UPI' : 'CARD';

    const result = await createPaymentIntent(req.user!.id, method);
    if (result.error) {
      res.status(result.status).json({ detail: result.error });
      return;
    }
    res.status(result.status).json(result.intent);
  });

  app.post('/api/payments/confirm/', requireAuth, (req: AuthenticatedRequest, res) => {
    const rawMethod = String(req.body?.payment_method ?? 'CARD').toUpperCase();
    const method: PaymentMethod =
      rawMethod === 'COD' ? 'COD' : rawMethod === 'UPI' ? 'UPI' : 'CARD';

    const result = confirmPaymentAndCreateOrder(req.user!.id, {
      intent_id: String(req.body?.intent_id ?? ''),
      customer_name: String(req.body?.customer_name ?? ''),
      email: String(req.body?.email ?? ''),
      phone: String(req.body?.phone ?? ''),
      address: String(req.body?.address ?? ''),
      city: String(req.body?.city ?? ''),
      postal_code: String(req.body?.postal_code ?? ''),
      payment_method: method,
      card_last4: typeof req.body?.card_last4 === 'string' ? req.body.card_last4 : undefined,
      card_brand: typeof req.body?.card_brand === 'string' ? req.body.card_brand : undefined,
      upi_id: typeof req.body?.upi_id === 'string' ? req.body.upi_id : undefined,
    });

    if (result.error) {
      res.status(result.status).json({ detail: result.error });
      return;
    }
    res.status(result.status).json(result.order);
  });

  app.get('/api/orders/', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json(getUserOrders(req.user!.id));
  });

  app.get('/api/orders/:orderNumber/', (req, res) => {
    const order = getOrderByNumber(req.params.orderNumber);
    if (!order) {
      res.status(404).json({ detail: 'No order found with that reference number.' });
      return;
    }
    res.json(order);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Atelier Nord server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import { startScheduledCatalogSync, syncCatalogFromSource } from './server/catalogSync';
import {
  hashPasscode,
  loadStore,
  OrderItemInput,
  OrderRecord,
  OrderStatus,
  saveStore,
  toPublicProduct,
  verifyPasscodeHash,
} from './server/store';

const PORT = Number(process.env.PORT) || 3000;
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;
const activeTokens = new Map<string, number>();

function issueToken(): string {
  const token = crypto.randomBytes(32).toString('hex');
  activeTokens.set(token, Date.now() + TOKEN_TTL_MS);
  return token;
}

function isTokenValid(token: string): boolean {
  const expiry = activeTokens.get(token);
  if (!expiry) return false;
  if (Date.now() > expiry) {
    activeTokens.delete(token);
    return false;
  }
  return true;
}

function timingSafeMatch(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token || !isTokenValid(token)) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  next();
}

function computeTelemetry(orders: OrderRecord[], catalog: ReturnType<typeof loadStore>['catalog']) {
  const priceMap = new Map<string, { price: number; basePrice: number }>();
  for (const p of catalog) {
    priceMap.set(p.id, { price: p.price, basePrice: p.basePrice });
  }

  let revenue = 0;
  let supplierCost = 0;

  for (const order of orders) {
    revenue += order.total;
    if (order.lineItems && order.lineItems.length > 0) {
      for (const li of order.lineItems) {
        const entry = priceMap.get(li.productId);
        const unitBase =
          typeof li.basePrice === 'number' && li.basePrice > 0
            ? li.basePrice
            : entry
              ? entry.basePrice
              : Math.round(li.price / 1.19);
        supplierCost += unitBase * li.qty;
      }
    } else {
      supplierCost += Math.round(order.total / 1.19);
    }
  }

  const packaging = orders.length * 300;
  const deliveryCost = orders.reduce(
    (sum, o) => sum + (o.zone.toLowerCase().includes('outside') ? 180 : 120),
    0
  );
  const netProfit = revenue - supplierCost - packaging - deliveryCost;
  const margin = revenue > 0 ? Number(((netProfit / revenue) * 100).toFixed(1)) : 0;

  return {
    revenue,
    supplierCost,
    packaging,
    deliveryCost,
    netProfit,
    margin,
  };
}

export function createApiApp() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  // Public Storefront Endpoints (zero sourcing/markup metadata exposed)
  app.get('/api/products', async (_req, res) => {
    const catalog = await syncCatalogFromSource(false);
    res.json({
      products: catalog.map(toPublicProduct),
    });
  });

  app.get('/api/products/:id', async (req, res) => {
    const catalog = await syncCatalogFromSource(false);
    const id = String(req.params.id || '').trim();
    const product = catalog.find((p) => p.id === id);
    if (!product) {
      res.status(404).json({ error: 'Fragrance not found' });
      return;
    }
    res.json({ product: toPublicProduct(product) });
  });

  app.post('/api/orders', async (req, res) => {
    const body = req.body as {
      name?: unknown;
      ig?: unknown;
      phone?: unknown;
      email?: unknown;
      address?: unknown;
      zone?: unknown;
      items?: unknown;
    };

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const ig = typeof body.ig === 'string' ? body.ig.trim() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const address = typeof body.address === 'string' ? body.address.trim() : '';
    const zoneRaw = typeof body.zone === 'string' ? body.zone.trim() : 'dhaka';

    if (!name || name.length > 100) {
      res.status(400).json({ error: 'Please provide your name.' });
      return;
    }
    if (!ig || !ig.startsWith('@') || ig.length > 60) {
      res.status(400).json({ error: 'Instagram handle must begin with @.' });
      return;
    }
    if (!phone || phone.length < 6 || phone.length > 30) {
      res.status(400).json({ error: 'Please provide a valid phone number.' });
      return;
    }
    if (!email || !email.includes('@') || email.length > 120) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (!address || address.length > 250) {
      res.status(400).json({ error: 'Please provide your shipping address.' });
      return;
    }

    const rawItems = Array.isArray(body.items) ? body.items : [];
    if (rawItems.length === 0) {
      res.status(400).json({ error: 'Your shopping bag is empty.' });
      return;
    }

    const catalog = await syncCatalogFromSource(false);
    const verifiedItems: OrderItemInput[] = [];

    for (const raw of rawItems) {
      if (!raw || typeof raw !== 'object') continue;
      const r = raw as Record<string, unknown>;
      const productId = typeof r.productId === 'string' ? r.productId : '';
      const variationId = typeof r.variationId === 'string' ? r.variationId : '';
      const qty = Math.max(1, Math.min(20, Math.floor(Number(r.qty) || 1)));

      const product = catalog.find((p) => p.id === productId);
      if (product) {
        const variation =
          product.variations.find((v) => v.id === variationId) || product.variations[0];
        verifiedItems.push({
          id: `${product.id}-${variation.id}`,
          productId: product.id,
          name: product.name,
          brand: product.brand,
          spec: variation.label,
          qty,
          price: variation.price,
          basePrice: variation.basePrice,
          isPreOrder: !variation.available,
          sourceWeb: variation.sourceWeb || product.sourceWeb || 'sundora',
          sourceName: variation.sourceName || product.sourceName || 'Sundora',
          sourceUrl: variation.sourceUrl || product.sourceUrl || 'https://sundora.com.bd',
        });
      }
    }

    if (verifiedItems.length === 0) {
      res.status(400).json({ error: 'No valid fragrances found in your order.' });
      return;
    }

    const total = verifiedItems.reduce((sum, item) => sum + item.price * item.qty, 0);
    const ref = 'ORD-' + crypto.randomBytes(3).toString('hex').toUpperCase();
    const zone = zoneRaw === 'outside' ? 'Outside Dhaka' : 'Inside Dhaka';
    const sourceWebs = Array.from(
      new Set(verifiedItems.map((i) => i.sourceName).filter(Boolean) as string[])
    );

    const order: OrderRecord = {
      ref,
      name,
      ig,
      phone,
      email,
      address,
      zone,
      items: verifiedItems
        .map((i) => `${i.qty}x ${i.name}${i.isPreOrder ? ' (Pre Order)' : ''}`)
        .join(', '),
      lineItems: verifiedItems,
      total,
      status: 'pending',
      priority: true,
      date: 'Just Now',
      createdAt: Date.now(),
      sourceWebs,
    };

    const store = loadStore();
    saveStore({
      ...store,
      orders: [order, ...store.orders],
    });

    res.status(201).json({ order });
  });

  app.post('/api/preorders', async (req, res) => {
    const body = req.body as {
      productId?: unknown;
      variationLabel?: unknown;
      instagram?: unknown;
      email?: unknown;
    };
    const productId = typeof body.productId === 'string' ? body.productId.trim() : '';
    const variationLabel =
      typeof body.variationLabel === 'string' ? body.variationLabel.trim() : '';
    const instagram = typeof body.instagram === 'string' ? body.instagram.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';

    if (!instagram || !email.includes('@')) {
      res.status(400).json({ error: 'Instagram handle and valid email are required.' });
      return;
    }

    const store = loadStore();
    const product = store.catalog.find((p) => p.id === productId);
    const record = {
      id: 'PRE-' + crypto.randomBytes(3).toString('hex').toUpperCase(),
      productId,
      productName: product ? product.name : productId,
      variationLabel,
      instagram,
      email,
      createdAt: Date.now(),
    };

    saveStore({
      ...store,
      preOrders: [record, ...store.preOrders],
    });

    res.status(201).json({ ok: true, id: record.id });
  });

  app.post('/api/club', (req, res) => {
    const body = req.body as { email?: unknown };
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!email || !email.includes('@') || email.length > 120) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    const store = loadStore();
    if (!store.clubEmails.includes(email)) {
      saveStore({
        ...store,
        clubEmails: [email, ...store.clubEmails],
      });
    }
    res.status(201).json({ ok: true });
  });

  // Admin Auth & Protected Endpoints
  app.get('/api/admin/auth-status', (_req, res) => {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const store = loadStore();
    const mode = envPasscode ? 'env' : store.adminHash ? 'claimed' : 'unclaimed';
    res.json({ mode, configured: mode !== 'unclaimed' });
  });

  app.post('/api/admin/claim', (req, res) => {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const store = loadStore();
    if (envPasscode || store.adminHash) {
      res.status(403).json({ error: 'Admin passcode is already configured.' });
      return;
    }
    const body = req.body as { passcode?: unknown };
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (passcode.length < 6) {
      res.status(400).json({ error: 'Passcode must be at least 6 characters.' });
      return;
    }
    const adminHash = hashPasscode(passcode);
    saveStore({ ...store, adminHash });
    const token = issueToken();
    res.status(201).json({ token });
  });

  app.post('/api/admin/login', (req, res) => {
    const body = req.body as { passcode?: unknown };
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (!passcode) {
      res.status(400).json({ error: 'Passcode is required.' });
      return;
    }
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const store = loadStore();

    let valid = false;
    if (envPasscode) {
      valid = timingSafeMatch(passcode, envPasscode);
    } else if (store.adminHash) {
      valid = verifyPasscodeHash(passcode, store.adminHash);
    }

    if (!valid) {
      res.status(401).json({ error: 'Invalid passcode.' });
      return;
    }

    const token = issueToken();
    res.json({ token });
  });

  app.get('/api/admin/overview', requireAdmin, (_req, res) => {
    const store = loadStore();
    const telemetry = computeTelemetry(store.orders, store.catalog);

    const ordersBySource: Record<string, number> = {
      Sundora: 0,
      'Perfume Shop BD': 0,
      FragranceBD: 0,
    };
    for (const o of store.orders) {
      const webs =
        o.sourceWebs && o.sourceWebs.length > 0
          ? o.sourceWebs
          : Array.from(
              new Set((o.lineItems || []).map((li) => li.sourceName).filter(Boolean) as string[])
            );
      for (const w of webs) {
        ordersBySource[w] = (ordersBySource[w] || 0) + 1;
      }
    }

    res.json({
      orders: store.orders,
      preOrdersCount: store.preOrders.length,
      clubCount: store.clubEmails.length,
      catalogCount: store.catalog.length,
      inStockCount: store.catalog.filter((p) => p.available).length,
      multiSourceCount: store.catalog.filter(
        (p) =>
          p.id.startsWith('psb-') ||
          p.id.startsWith('fbd-') ||
          p.variations.some((v) => v.sourceWeb && v.sourceWeb !== 'sundora')
      ).length,
      ordersBySource,
      sources: [
        { name: 'Sundora', url: 'https://sundora.com.bd', active: true },
        { name: 'Perfume Shop BD', url: 'https://perfumeshop.com.bd', active: true },
        { name: 'FragranceBD', url: 'https://fragrancebd.com', active: true },
      ],
      lastSyncedAt: store.lastSyncedAt,
      telemetry,
    });
  });

  app.patch('/api/admin/orders/:ref', requireAdmin, (req, res) => {
    const ref = String(req.params.ref || '').trim();
    const body = req.body as { status?: unknown };
    const status = typeof body.status === 'string' ? (body.status as OrderStatus) : null;
    if (!status || !['pending', 'confirmed', 'delivered'].includes(status)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }
    const store = loadStore();
    const exists = store.orders.some((o) => o.ref === ref);
    if (!exists) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const nextOrders = store.orders.map((o) => (o.ref === ref ? { ...o, status } : o));
    saveStore({ ...store, orders: nextOrders });
    res.json({ orders: nextOrders });
  });

  app.post('/api/admin/sync', requireAdmin, async (_req, res) => {
    const catalog = await syncCatalogFromSource(true);
    const store = loadStore();
    res.json({
      catalogCount: catalog.length,
      lastSyncedAt: store.lastSyncedAt,
    });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  return app;
}

export async function startServer() {
  const app = createApiApp();

  // Start background catalog sync immediately
  startScheduledCatalogSync();

  const isCompiledBundle =
    path.basename(process.argv[1] || '') === 'server.js' ||
    import.meta.url.endsWith('/server.js');
  const isProduction = process.env.NODE_ENV === 'production' || isCompiledBundle;

  // Frontend middleware / static serving
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Maison de L'Original server listening on http://localhost:${PORT}`);
  });
}

const entryArg = path.basename(process.argv[1] || '');
const isDirectServerRun =
  !process.env.VERCEL &&
  !process.env.AWS_LAMBDA_FUNCTION_NAME &&
  (entryArg === 'server.ts' ||
    entryArg === 'server.js' ||
    entryArg === 'server' ||
    import.meta.url.endsWith('/server.js'));

if (isDirectServerRun) {
  void startServer();
}

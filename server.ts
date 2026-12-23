import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';

type ExportScope = 'cv' | 'cover-letter' | 'both';
type OrderStatus = 'pending' | 'paid' | 'expired';

interface ExportOrderRecord {
  orderId: string;
  exportScope: ExportScope;
  cvTitle: string;
  customerEmail: string;
  amountCents: number;
  currency: string;
  status: OrderStatus;
  createdAt: number;
  expiresAt: number;
  paidAt: number | null;
  providerRef: string | null;
}

interface RawBodyRequest extends Request {
  rawBody?: Buffer;
}

const PORT = Number.parseInt(process.env.PORT || '3000', 10) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Server-only secrets. Ephemeral random signing key fallback is used only for local runtime
// if EXPORT_TOKEN_SECRET is unset (never hardcoded, never sent to the browser).
const TOKEN_SECRET =
  process.env.EXPORT_TOKEN_SECRET && process.env.EXPORT_TOKEN_SECRET.trim().length > 0
    ? process.env.EXPORT_TOKEN_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const WEBHOOK_SECRET = (process.env.PAYMENT_WEBHOOK_SECRET || '').trim();
const EXPORT_PRICE_CENTS = Math.max(
  100,
  Number.parseInt(process.env.EXPORT_PRICE_CENTS || '200', 10) || 200
);
const EXPORT_CURRENCY = (process.env.EXPORT_CURRENCY || 'USD').trim().toUpperCase().slice(0, 3) || 'USD';

const ORDER_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const DOWNLOAD_TOKEN_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MAX_ORDERS = 5000;
const MAX_CONSUMED_JTIS = 10000;

const orders = new Map<string, ExportOrderRecord>();
const consumedJtis = new Map<string, number>();

function pruneExpiredState(): void {
  const now = Date.now();
  for (const [id, order] of orders.entries()) {
    if (order.status === 'pending' && order.expiresAt <= now) {
      order.status = 'expired';
    }
    if (now - order.createdAt > ORDER_TTL_MS * 2) {
      orders.delete(id);
    }
  }
  if (orders.size > MAX_ORDERS) {
    const overflow = orders.size - MAX_ORDERS;
    let removed = 0;
    for (const id of orders.keys()) {
      orders.delete(id);
      removed += 1;
      if (removed >= overflow) break;
    }
  }
  for (const [jti, exp] of consumedJtis.entries()) {
    if (exp <= now) consumedJtis.delete(jti);
  }
  if (consumedJtis.size > MAX_CONSUMED_JTIS) {
    consumedJtis.clear();
  }
}

function isValidExportScope(value: unknown): value is ExportScope {
  return value === 'cv' || value === 'cover-letter' || value === 'both';
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signTokenPayload(payloadB64: string): string {
  return crypto.createHmac('sha256', TOKEN_SECRET).update(payloadB64).digest('base64url');
}

function verifyWebhookSignature(rawBody: Buffer, headerSig: string): boolean {
  if (!WEBHOOK_SECRET || !headerSig) return false;
  const normalized = headerSig.replace(/^sha256=/i, '').trim();
  const expected = crypto.createHmac('sha256', WEBHOOK_SECRET).update(rawBody).digest('hex');
  return safeEqualHex(normalized.toLowerCase(), expected.toLowerCase());
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

function createOrderId(): string {
  return `ord_${crypto.randomBytes(12).toString('base64url')}`;
}

function isValidOrderId(value: unknown): value is string {
  return typeof value === 'string' && /^ord_[A-Za-z0-9_-]{12,32}$/.test(value);
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(
    express.json({
      limit: '64kb',
      verify: (req: RawBodyRequest, _res, buf) => {
        req.rawBody = Buffer.from(buf);
      },
    })
  );

  // Public non-secret checkout configuration status
  app.get('/api/export/config', (_req: Request, res: Response) => {
    res.json({
      priceCents: EXPORT_PRICE_CENTS,
      currency: EXPORT_CURRENCY,
      webhookConfigured: WEBHOOK_SECRET.length > 0,
      tokenSigningMode: process.env.EXPORT_TOKEN_SECRET ? 'configured' : 'ephemeral-dev',
      tokenTtlSeconds: Math.floor(DOWNLOAD_TOKEN_TTL_MS / 1000),
    });
  });

  // Create a pending export order (server owns price, currency, and initial status)
  app.post('/api/export/orders', (req: Request, res: Response) => {
    pruneExpiredState();
    const scopeRaw = req.body?.exportScope;
    const exportScope: ExportScope = isValidExportScope(scopeRaw) ? scopeRaw : 'cv';
    const cvTitle = sanitizeText(req.body?.cvTitle, 120) || 'CareerCanvas CV';
    const customerEmail = sanitizeText(req.body?.customerEmail, 160);
    if (customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }

    const now = Date.now();
    const order: ExportOrderRecord = {
      orderId: createOrderId(),
      exportScope,
      cvTitle,
      customerEmail,
      amountCents: EXPORT_PRICE_CENTS,
      currency: EXPORT_CURRENCY,
      status: 'pending',
      createdAt: now,
      expiresAt: now + ORDER_TTL_MS,
      paidAt: null,
      providerRef: null,
    };

    orders.set(order.orderId, order);
    res.status(201).json({
      orderId: order.orderId,
      status: order.status,
      exportScope: order.exportScope,
      amountCents: order.amountCents,
      currency: order.currency,
      expiresAt: order.expiresAt,
      webhookConfigured: WEBHOOK_SECRET.length > 0,
    });
  });

  // Query server-authoritative order status (read-only)
  app.get('/api/export/orders/:orderId', (req: Request, res: Response) => {
    pruneExpiredState();
    const orderId = req.params.orderId;
    if (!isValidOrderId(orderId)) {
      res.status(400).json({ error: 'Invalid order identifier.' });
      return;
    }
    const order = orders.get(orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found or expired.' });
      return;
    }
    res.json({
      orderId: order.orderId,
      status: order.status,
      exportScope: order.exportScope,
      amountCents: order.amountCents,
      currency: order.currency,
      paidAt: order.paidAt,
      expiresAt: order.expiresAt,
    });
  });

  // Payment provider webhook — marks an order as paid ONLY after HMAC-SHA256 verification
  app.post('/api/export/webhook', (req: RawBodyRequest, res: Response) => {
    pruneExpiredState();
    if (!WEBHOOK_SECRET) {
      res.status(503).json({
        error: 'Payment webhook secret is not configured on the server.',
      });
      return;
    }
    const signature =
      (typeof req.headers['x-webhook-signature'] === 'string'
        ? req.headers['x-webhook-signature']
        : '') ||
      (typeof req.headers['x-signature-sha256'] === 'string'
        ? req.headers['x-signature-sha256']
        : '');

    const rawBody = req.rawBody;
    if (!rawBody || !verifyWebhookSignature(rawBody, signature)) {
      res.status(401).json({ error: 'Invalid webhook signature.' });
      return;
    }

    const orderId = req.body?.orderId;
    const eventType = sanitizeText(req.body?.event, 64).toLowerCase();
    const providerRef = sanitizeText(req.body?.providerRef, 128) || null;
    const paidAmount = req.body?.amountCents;
    const paidCurrency = sanitizeText(req.body?.currency, 3).toUpperCase();

    if (!isValidOrderId(orderId)) {
      res.status(400).json({ error: 'Invalid orderId in webhook payload.' });
      return;
    }
    const order = orders.get(orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if (eventType !== 'order.paid' && eventType !== 'payment.succeeded') {
      res.status(200).json({ received: true, ignored: true });
      return;
    }
    if (typeof paidAmount === 'number' && paidAmount < order.amountCents) {
      res.status(400).json({ error: 'Paid amount is less than order total.' });
      return;
    }
    if (paidCurrency && paidCurrency !== order.currency) {
      res.status(400).json({ error: 'Currency mismatch.' });
      return;
    }

    if (order.status !== 'paid') {
      order.status = 'paid';
      order.paidAt = Date.now();
      order.providerRef = providerRef;
    }
    res.status(200).json({ received: true, orderId: order.orderId, status: order.status });
  });

  // Issue a short-lived signed download token (5-min TTL, single-use jti) ONLY for paid orders
  app.post('/api/export/token', (req: Request, res: Response) => {
    pruneExpiredState();
    const orderId = req.body?.orderId;
    if (!isValidOrderId(orderId)) {
      res.status(400).json({ error: 'Invalid order identifier.' });
      return;
    }
    const order = orders.get(orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found or expired.' });
      return;
    }
    if (order.status !== 'paid') {
      res.status(402).json({
        error: 'Payment has not been verified by the server webhook yet.',
        status: order.status,
      });
      return;
    }

    const now = Date.now();
    const exp = now + DOWNLOAD_TOKEN_TTL_MS;
    const jti = crypto.randomBytes(12).toString('base64url');
    const payload = {
      orderId: order.orderId,
      exportScope: order.exportScope,
      jti,
      iat: now,
      exp,
    };
    const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const sig = signTokenPayload(payloadB64);

    res.json({
      token: `${payloadB64}.${sig}`,
      expiresAt: exp,
      exportScope: order.exportScope,
      orderId: order.orderId,
    });
  });

  // Verify & consume a short-lived single-use download token immediately before PDF export
  app.post('/api/export/verify-token', (req: Request, res: Response) => {
    pruneExpiredState();
    const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    if (!token || token.length > 1024 || !token.includes('.')) {
      res.status(400).json({ valid: false, error: 'Malformed download token.' });
      return;
    }
    const parts = token.split('.');
    if (parts.length !== 2) {
      res.status(400).json({ valid: false, error: 'Malformed download token.' });
      return;
    }
    const [payloadB64, providedSig] = parts;
    const expectedSig = signTokenPayload(payloadB64);
    if (!safeEqualHex(providedSig, expectedSig)) {
      res.status(401).json({ valid: false, error: 'Invalid token signature.' });
      return;
    }

    let payload: { orderId?: string; exportScope?: string; jti?: string; exp?: number };
    try {
      payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    } catch {
      res.status(400).json({ valid: false, error: 'Corrupted token payload.' });
      return;
    }

    if (
      !payload.orderId ||
      !isValidOrderId(payload.orderId) ||
      !isValidExportScope(payload.exportScope) ||
      typeof payload.jti !== 'string' ||
      typeof payload.exp !== 'number'
    ) {
      res.status(400).json({ valid: false, error: 'Invalid token claims.' });
      return;
    }

    const now = Date.now();
    if (payload.exp <= now) {
      res.status(401).json({ valid: false, error: 'Download token has expired. Request a new one.' });
      return;
    }
    if (consumedJtis.has(payload.jti)) {
      res.status(409).json({ valid: false, error: 'Download token has already been used.' });
      return;
    }

    const order = orders.get(payload.orderId);
    if (!order || order.status !== 'paid') {
      res.status(402).json({ valid: false, error: 'Order is no longer verified as paid.' });
      return;
    }

    consumedJtis.set(payload.jti, payload.exp);
    res.json({
      valid: true,
      orderId: order.orderId,
      exportScope: order.exportScope,
      expiresAt: payload.exp,
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    // Vite 8.3 middlewareMode still emits transport.connect(...) targeting port 24678 inside
    // /@vite/client even when hmr: false and ws: false. Disable only the dead WS connect call
    // while keeping updateStyle/removeStyle/createHotContext exports intact for CSS & modules.
    app.get('/@vite/client', async (_req: Request, res: Response, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR WebSocket disabled in server middleware mode */'
        );
        res.setHeader('Cache-Control', 'no-store');
        res.type('application/javascript').send(patched);
      } catch (err) {
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexHtml = path.join(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found.' });
        return;
      }
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(503).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CareerCanvas server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

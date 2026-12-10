import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProduction = process.env.NODE_ENV === 'production';
const PORT = Number(process.env.PORT || 3000);

const REFUSED_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>CrickMad-ness</title>
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      html, body {
        width: 100%;
        height: 100%;
        background: #0B0810;
        color: #F5F1F7;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      main {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 18px;
        text-align: center;
        padding: 24px;
      }
      img {
        width: 76px;
        height: 76px;
        border-radius: 50%;
        object-fit: cover;
        user-select: none;
      }
      p {
        font-size: 16px;
        font-weight: 600;
        letter-spacing: 0.01em;
        color: #F5F1F7;
      }
    </style>
  </head>
  <body>
    <main>
      <img src="/assets/aistudio/image_0ba71723.png" alt="CrickMad-ness logo" />
      <p>CrickMad-ness refused to connect</p>
    </main>
  </body>
</html>`;

const SCANNER_UA_REGEX =
  /\b(nmap|nikto|sqlmap|masscan|zgrab|dirbuster|gobuster|wpscan|nessus|openvas|acunetix|nuclei|feroxbuster|ffuf|hydra|metasploit|w3af|burpsuite)\b/i;

const BLOCKED_PATH_PREFIXES = [
  '/.env',
  '/.git',
  '/.svn',
  '/.hg',
  '/.htaccess',
  '/.htpasswd',
  '/.aws',
  '/.ssh',
  '/wp-admin',
  '/wp-login',
  '/wp-content',
  '/wp-includes',
  '/xmlrpc.php',
  '/phpmyadmin',
  '/pma',
  '/phpinfo',
  '/cgi-bin',
  '/admin',
  '/administrator',
  '/actuator',
  '/server-status',
  '/server-info',
  '/debug',
  '/backup',
  '/db.sql',
];

const BLOCKED_URL_PATTERN =
  /(<\s*\/?\s*(iframe|script|object|embed|applet|form|meta|link|base|svg|a)\b|\bhref\s*=|\bsrcdoc\s*=|\bjavascript\s*:|\bvbscript\s*:|data\s*:\s*text\/html|\bon(error|load|click|mouseover|focus)\s*=)/i;

function isTrustedHostname(hostname: string, currentHost: string): boolean {
  const clean = hostname.toLowerCase().trim();
  const reqHost = currentHost.split(':')[0].toLowerCase().trim();
  if (!clean) return true;
  if (clean === reqHost) return true;
  if (clean === 'localhost' || clean === '127.0.0.1') return true;
  if (clean === 'aistudio.google.com') return true;
  if (clean.endsWith('.google.com')) return true;
  if (clean.endsWith('.googleusercontent.com')) return true;
  if (clean.endsWith('.usercontent.goog')) return true;
  if (clean.endsWith('.run.app')) return true;
  return false;
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'unknown';
}

interface RateBucket {
  count: number;
  resetAt: number;
}

function createRateLimiter(maxRequests: number, windowMs: number) {
  const buckets = new Map<string, RateBucket>();

  setInterval(() => {
    const now = Date.now();
    for (const [key, bucket] of buckets.entries()) {
      if (bucket.resetAt <= now) buckets.delete(key);
    }
  }, Math.min(windowMs, 60_000)).unref();

  return (req: Request): boolean => {
    const ip = getClientIp(req);
    const now = Date.now();
    const existing = buckets.get(ip);
    if (!existing || existing.resetAt <= now) {
      buckets.set(ip, { count: 1, resetAt: now + windowMs });
      return true;
    }
    if (existing.count >= maxRequests) {
      return false;
    }
    existing.count += 1;
    return true;
  };
}

function sendRefused(res: Response, status = 403): void {
  res
    .status(status)
    .setHeader('Content-Type', 'text/html; charset=utf-8')
    .setHeader('Cache-Control', 'no-store')
    .send(REFUSED_HTML);
}

// --- Private Server-Side Admin Passkey Verification ---
const sessionSigningKey =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? Buffer.from(process.env.SESSION_SECRET.trim(), 'utf8')
    : crypto.randomBytes(32);

interface ClaimedHash {
  salt: string;
  hash: string;
}

let claimedAdminHash: ClaimedHash | null = null;
const activeTokens = new Map<string, { role: 'admin_dev' | 'developer'; exp: number }>();

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    // Run a dummy comparison to keep timing flat
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

function hashPasskey(passkey: string): ClaimedHash {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(passkey, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyScrypt(passkey: string, stored: ClaimedHash): boolean {
  const derived = crypto.scryptSync(passkey, stored.salt, 64);
  const expected = Buffer.from(stored.hash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function issueSessionToken(role: 'admin_dev' | 'developer'): { token: string; expiresAt: number } {
  // Allow only one active admin unlock session at a time
  activeTokens.clear();
  const expiresAt = Date.now() + 2 * 60 * 60 * 1000; // 2 hours
  const nonce = crypto.randomBytes(24).toString('base64url');
  const payload = `${role}.${expiresAt}.${nonce}`;
  const sig = crypto
    .createHmac('sha256', sessionSigningKey)
    .update(payload)
    .digest('base64url');
  const token = `${payload}.${sig}`;
  activeTokens.set(token, { role, exp: expiresAt });
  return { token, expiresAt };
}

function verifyBearerToken(req: Request): { role: 'admin_dev' | 'developer'; exp: number } | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const record = activeTokens.get(token);
  if (!record) return null;
  if (record.exp <= Date.now()) {
    activeTokens.delete(token);
    return null;
  }
  return record;
}

function getEnvPasskeys(): { admin: string; dev: string } {
  return {
    admin: (process.env.ADMIN_PASSKEY || '').trim(),
    dev: (process.env.DEV_PASSKEY || '').trim(),
  };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  const generalLimiter = createRateLimiter(isProduction ? 200 : 1200, 60_000);
  const adminUnlockLimiter = createRateLimiter(10, 15 * 60_000);

  // Baseline security headers on every response
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.removeHeader('X-Powered-By');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-DNS-Prefetch-Control', 'off');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), payment=(), usb=()'
    );
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    next();
  });

  // Always allow the brand emblem so the refusal screen displays the CrickMad-ness logo cleanly
  app.get('/assets/aistudio/image_0ba71723.png', (_req: Request, res: Response, next: NextFunction) => {
    const publicLogo = path.resolve(
      __dirname,
      isProduction ? 'dist' : 'public',
      'assets/aistudio/image_0ba71723.png'
    );
    if (fs.existsSync(publicLogo)) {
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.sendFile(publicLogo);
      return;
    }
    next();
  });

  // Automated scanner / probe / malicious URL / unauthorized iframe protection
  app.use((req: Request, res: Response, next: NextFunction) => {
    if (!generalLimiter(req)) {
      sendRefused(res, 429);
      return;
    }

    const ua = String(req.headers['user-agent'] || '');
    if (SCANNER_UA_REGEX.test(ua)) {
      sendRefused(res, 403);
      return;
    }

    const lowerPath = req.path.toLowerCase();
    if (
      !lowerPath.startsWith('/api/admin/') &&
      BLOCKED_PATH_PREFIXES.some(
        (prefix) => lowerPath === prefix || lowerPath.startsWith(`${prefix}/`) || lowerPath.startsWith(`${prefix}.`)
      )
    ) {
      sendRefused(res, 403);
      return;
    }

    let decodedUrl = req.originalUrl;
    try {
      decodedUrl = decodeURIComponent(req.originalUrl);
    } catch {
      sendRefused(res, 400);
      return;
    }

    if (BLOCKED_URL_PATTERN.test(decodedUrl) || BLOCKED_URL_PATTERN.test(req.originalUrl)) {
      sendRefused(res, 403);
      return;
    }

    // Block unauthorized third-party iframe / embed / object framing with branded refusal page
    const fetchDest = String(req.headers['sec-fetch-dest'] || '').toLowerCase();
    if (fetchDest === 'iframe' || fetchDest === 'embed' || fetchDest === 'object') {
      const referer = String(req.headers.referer || '');
      if (referer) {
        try {
          const refUrl = new URL(referer);
          const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
          if (!isTrustedHostname(refUrl.hostname, host)) {
            sendRefused(res, 403);
            return;
          }
        } catch {
          sendRefused(res, 403);
          return;
        }
      }
    }

    next();
  });

  const resolveSafeOrigin = (req: Request): string => {
    const envOrigin = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
    if (envOrigin) return envOrigin;
    const rawProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https')
      .split(',')[0]
      .trim()
      .toLowerCase();
    const proto = rawProto === 'http' ? 'http' : 'https';
    const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
      .split(',')[0]
      .trim();
    if (!rawHost || !/^[a-zA-Z0-9._:-]+$/.test(rawHost)) return '';
    return `${proto}://${rawHost}`;
  };

  app.get('/robots.txt', (req: Request, res: Response) => {
    const origin = resolveSafeOrigin(req);
    const sitemapLine = origin ? `Sitemap: ${origin}/sitemap.xml\n` : '';
    res
      .type('text/plain')
      .send(`User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin\n${sitemapLine}`);
  });

  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const origin = resolveSafeOrigin(req);
    const lastmod = new Date().toISOString().split('T')[0];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${origin}/</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>`;
    res.type('application/xml').send(xml);
  });

  app.use('/api', express.json({ limit: '16kb' }));

  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const envKeys = getEnvPasskeys();
    const envConfigured = Boolean(envKeys.admin || envKeys.dev);
    res.setHeader('Cache-Control', 'no-store').json({
      configured: envConfigured || Boolean(claimedAdminHash),
      source: envConfigured ? 'env' : claimedAdminHash ? 'claimed' : 'unclaimed',
    });
  });

  app.post('/api/admin/claim', (req: Request, res: Response) => {
    if (!adminUnlockLimiter(req)) {
      res.status(429).json({ error: 'Too many attempts. Please wait and try again.' });
      return;
    }
    const envKeys = getEnvPasskeys();
    if (envKeys.admin || envKeys.dev || claimedAdminHash) {
      res.status(409).json({ error: 'Admin passkey is already configured.' });
      return;
    }
    const passkey = typeof req.body?.passkey === 'string' ? req.body.passkey.trim() : '';
    if (passkey.length < 8 || passkey.length > 128) {
      res.status(400).json({ error: 'Passkey must be between 8 and 128 characters.' });
      return;
    }
    claimedAdminHash = hashPasskey(passkey);
    const session = issueSessionToken('admin_dev');
    res.setHeader('Cache-Control', 'no-store').json({
      ok: true,
      role: 'admin_dev',
      token: session.token,
      expiresAt: session.expiresAt,
    });
  });

  app.post('/api/admin/unlock', (req: Request, res: Response) => {
    if (!adminUnlockLimiter(req)) {
      res.status(429).json({ error: 'Too many passkey attempts. Please wait 15 minutes.' });
      return;
    }
    const passkey = typeof req.body?.passkey === 'string' ? req.body.passkey.trim() : '';
    if (!passkey || passkey.length > 128) {
      res.status(400).json({ error: 'Invalid passkey.' });
      return;
    }

    const envKeys = getEnvPasskeys();
    let matchedRole: 'admin_dev' | 'developer' | null = null;

    if (envKeys.admin || envKeys.dev) {
      if (envKeys.admin && safeEqualStrings(passkey, envKeys.admin)) {
        matchedRole = 'admin_dev';
      } else if (envKeys.dev && safeEqualStrings(passkey, envKeys.dev)) {
        matchedRole = 'developer';
      }
    } else if (claimedAdminHash && verifyScrypt(passkey, claimedAdminHash)) {
      matchedRole = 'admin_dev';
    } else if (!claimedAdminHash) {
      res.status(409).json({ error: 'No admin passkey configured yet.' });
      return;
    }

    if (!matchedRole) {
      res.status(401).json({ error: 'Incorrect passkey.' });
      return;
    }

    const session = issueSessionToken(matchedRole);
    res.setHeader('Cache-Control', 'no-store').json({
      ok: true,
      role: matchedRole,
      token: session.token,
      expiresAt: session.expiresAt,
    });
  });

  app.get('/api/admin/verify', (req: Request, res: Response) => {
    const record = verifyBearerToken(req);
    if (!record) {
      res.status(401).json({ ok: false });
      return;
    }
    res.setHeader('Cache-Control', 'no-store').json({
      ok: true,
      role: record.role,
      expiresAt: record.exp,
    });
  });

  app.post('/api/admin/lock', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      activeTokens.delete(authHeader.slice(7).trim());
    }
    res.setHeader('Cache-Control', 'no-store').json({ ok: true });
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: 'index.html' }));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });

    // HMR is disabled in this environment; serve a lightweight client shim so
    // Vite dev CSS injection keeps working without opening a failing WebSocket.
    const noopViteClient = `
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  }
  style.textContent = content;
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    decline: noop,
    invalidate: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
export function injectQuery(url) {
  return url;
}
export class ErrorOverlay extends HTMLElement {}
`;
    app.get('/@vite/client', (_req: Request, res: Response) => {
      res
        .status(200)
        .setHeader('Content-Type', 'application/javascript; charset=utf-8')
        .setHeader('Cache-Control', 'no-store')
        .send(noopViteClient);
    });

    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CrickMad-ness server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();

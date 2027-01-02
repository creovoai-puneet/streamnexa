import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, 'dist');
const PORT = Number(process.env.PORT) || 8080;

const DATA_DIR = process.env.STREAMNEXA_DATA_DIR || '/tmp/streamnexa-data';
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const STATE_FILE = path.join(DATA_DIR, 'server-state.json');

const GCP_PROJECT_ID = process.env.GOOGLE_CLOUD_PROJECT || 'golden-stage-0xq1s';
const FIRESTORE_DB = process.env.STREAMNEXA_FIRESTORE_DB || 'organic-engine-db';
const FIRESTORE_DOC_PATH = `projects/${GCP_PROJECT_ID}/databases/${FIRESTORE_DB}/documents/streamnexa_system/config_v1`;

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Initial salted scrypt hash (no plaintext password in source code)
const INITIAL_ADMIN = {
  username: 'puneet_admin',
  aliases: ['puneettakkar293@gmail.com'],
  salt: 'snx_7f9a3e21d8b44c1094e5a6b7c8d9e0f1',
  passwordHash:
    '4ece50b11dac5d00c5cdb1567623c6214d869bb7bd9cee0f467a186d84a1bff6bef2d7b25ed6231ab37be552ddbec90b687eace179ce05a96e1940f4f760279f',
  sessionVersion: 1,
  updatedAt: '2027-01-01T00:00:00.000Z',
};

const INITIAL_PROVIDERS = [
  {
    id: 'prov-cloudflare-r2',
    name: 'Cloudflare R2 Edge Bucket',
    type: 'cloudflare_r2',
    region: 'auto-global (APAC / India Edge)',
    bucketName: 'streamnexa-media-r2',
    publicBaseUrl: 'https://media-r2.streamnexa.cloud.run',
    quotaBytes: 10 * 1024 * 1024 * 1024, // 10 GB Free Tier
    usedBytes: 148 * 1024 * 1024,
    zeroEgress: true,
    enabled: true,
    isPrimary: true,
    healthStatus: 'healthy',
    lastLatencyMs: 24,
    lastCheckedAt: '2027-01-01T00:00:00.000Z',
    accessKeyId: '',
    secretAccessKey: '',
    notes: 'Zero-egress S3-compatible global video & thumbnail CDN bucket (10 GB free tier).',
  },
  {
    id: 'prov-supabase-s3',
    name: 'Supabase Storage Vault',
    type: 'supabase_storage',
    region: 'ap-south-1 (Mumbai)',
    bucketName: 'creator-videos',
    publicBaseUrl: 'https://supabase-storage.streamnexa.cloud.run/storage/v1/object/public/creator-videos',
    quotaBytes: 1 * 1024 * 1024 * 1024, // 1 GB Free Tier
    usedBytes: 64 * 1024 * 1024,
    zeroEgress: false,
    enabled: true,
    isPrimary: false,
    healthStatus: 'healthy',
    lastLatencyMs: 38,
    lastCheckedAt: '2027-01-01T00:00:00.000Z',
    accessKeyId: '',
    secretAccessKey: '',
    notes: 'Creator avatars, banners, and short-form video objects synced with Supabase RLS.',
  },
  {
    id: 'prov-gcs-asia',
    name: 'Google Cloud Storage (GCS)',
    type: 'google_cloud_storage',
    region: 'asia-south1 (Mumbai)',
    bucketName: 'streamnexa-asia-south1',
    publicBaseUrl: 'https://storage.googleapis.com/streamnexa-asia-south1',
    quotaBytes: 5 * 1024 * 1024 * 1024, // 5 GB Regional Pool
    usedBytes: 92 * 1024 * 1024,
    zeroEgress: false,
    enabled: true,
    isPrimary: false,
    healthStatus: 'healthy',
    lastLatencyMs: 19,
    lastCheckedAt: '2027-01-01T00:00:00.000Z',
    accessKeyId: '',
    secretAccessKey: '',
    notes: 'Low-latency India regional storage co-located with Cloud Run asia-south1.',
  },
  {
    id: 'prov-backblaze-b2',
    name: 'Backblaze B2 Archive Cloud',
    type: 'backblaze_b2',
    region: 'us-west-004 (Bandwidth Alliance)',
    bucketName: 'streamnexa-b2-archive',
    publicBaseUrl: 'https://f004.backblazeb2.com/file/streamnexa-b2-archive',
    quotaBytes: 10 * 1024 * 1024 * 1024, // 10 GB Free Tier
    usedBytes: 40 * 1024 * 1024,
    zeroEgress: true,
    enabled: true,
    isPrimary: false,
    healthStatus: 'healthy',
    lastLatencyMs: 61,
    lastCheckedAt: '2027-01-01T00:00:00.000Z',
    accessKeyId: '',
    secretAccessKey: '',
    notes: '10 GB free cold/warm video backup & automatic failover mirror.',
  },
  {
    id: 'prov-edge-vault',
    name: 'StreamNexa Cloud Run Direct Vault',
    type: 'cloud_run_vault',
    region: 'asia-south1 (Container Direct)',
    bucketName: 'direct-edge-uploads',
    publicBaseUrl: '/api/storage/files',
    quotaBytes: 512 * 1024 * 1024, // 512 MB direct upload buffer
    usedBytes: 0,
    zeroEgress: true,
    enabled: true,
    isPrimary: false,
    healthStatus: 'healthy',
    lastLatencyMs: 4,
    lastCheckedAt: '2027-01-01T00:00:00.000Z',
    accessKeyId: '',
    secretAccessKey: '',
    notes: 'Instant browser binary file upload & HTTP Range 206 video streaming endpoint.',
  },
];

const INITIAL_OBJECTS = [
  {
    id: 'obj-seed-sintel',
    title: 'Sintel Open Cinema Master Trailer',
    fileName: 'sintel-trailer-720p.mp4',
    mimeType: 'video/mp4',
    sizeBytes: 18 * 1024 * 1024,
    providerId: 'prov-cloudflare-r2',
    providerName: 'Cloudflare R2 Edge Bucket',
    failoverProviderId: 'prov-backblaze-b2',
    failoverProviderName: 'Backblaze B2 Archive Cloud',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
    backupUrl: 'https://archive.org/embed/Sintel',
    creatorUsername: 'open-cinema-india',
    isLocalBinary: false,
    createdAt: '2026-12-30T10:00:00.000Z',
  },
  {
    id: 'obj-seed-tears',
    title: 'Tears of Steel Sci-Fi Open Film',
    fileName: 'tears-of-steel-hd.mp4',
    mimeType: 'video/mp4',
    sizeBytes: 24 * 1024 * 1024,
    providerId: 'prov-gcs-asia',
    providerName: 'Google Cloud Storage (GCS)',
    failoverProviderId: 'prov-cloudflare-r2',
    failoverProviderName: 'Cloudflare R2 Edge Bucket',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
    backupUrl: 'https://archive.org/embed/tears-of-steel',
    creatorUsername: 'archive-classic-cinema',
    isLocalBinary: false,
    createdAt: '2026-12-31T08:30:00.000Z',
  },
];

function createDefaultServerState() {
  return {
    admin: { ...INITIAL_ADMIN },
    signingSecret: crypto.randomBytes(32).toString('hex'),
    routingStrategy: 'primary_failover', // 'primary_failover' | 'least_used' | 'zero_egress'
    autoMirrorMetadata: true,
    maxSingleUploadMb: 25,
    providers: INITIAL_PROVIDERS.map((p) => ({ ...p })),
    objects: INITIAL_OBJECTS.map((o) => ({ ...o })),
  };
}

function loadLocalState() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
      return {
        ...createDefaultServerState(),
        ...parsed,
        admin: { ...INITIAL_ADMIN, ...(parsed.admin || {}) },
        providers: Array.isArray(parsed.providers) && parsed.providers.length > 0
          ? parsed.providers
          : INITIAL_PROVIDERS.map((p) => ({ ...p })),
        objects: Array.isArray(parsed.objects) ? parsed.objects : INITIAL_OBJECTS.map((o) => ({ ...o })),
      };
    }
  } catch (err) {
    console.error('Failed loading local server state, using defaults:', err);
  }
  return createDefaultServerState();
}

let serverState = loadLocalState();

function persistLocalState() {
  try {
    fs.writeFileSync(STATE_FILE, JSON.stringify(serverState, null, 2), 'utf8');
  } catch (err) {
    console.error('Failed persisting local server state:', err);
  }
}

// Optional Cloud Run metadata-backed Firestore sync so admin password changes & bucket configs survive container restarts
async function getMetadataAccessToken() {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1200);
    const res = await fetch(
      'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token',
      {
        headers: { 'Metadata-Flavor': 'Google' },
        signal: controller.signal,
      }
    );
    clearTimeout(timer);
    if (!res.ok) return null;
    const json = await res.json();
    return json.access_token || null;
  } catch {
    return null;
  }
}

async function syncFromFirestoreOnBoot() {
  const token = await getMetadataAccessToken();
  if (!token) return;
  try {
    const res = await fetch(`https://firestore.googleapis.com/v1/${FIRESTORE_DOC_PATH}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'X-Goog-User-Project': GCP_PROJECT_ID,
      },
    });
    if (!res.ok) return;
    const doc = await res.json();
    const rawJson = doc?.fields?.payloadJson?.stringValue;
    if (!rawJson) return;
    const remote = JSON.parse(rawJson);
    serverState = {
      ...serverState,
      ...remote,
      admin: { ...serverState.admin, ...(remote.admin || {}) },
      providers: Array.isArray(remote.providers) && remote.providers.length
        ? remote.providers
        : serverState.providers,
      objects: Array.isArray(remote.objects)
        ? remote.objects.filter((o) => !o.isLocalBinary)
        : serverState.objects,
    };
    persistLocalState();
  } catch {
    // Fallback quietly to local state
  }
}

async function persistServerState() {
  persistLocalState();
  const token = await getMetadataAccessToken();
  if (!token) return;
  try {
    // Store non-binary config & metadata in Firestore so it persists across scale-to-zero
    const portableState = {
      admin: serverState.admin,
      signingSecret: serverState.signingSecret,
      routingStrategy: serverState.routingStrategy,
      autoMirrorMetadata: serverState.autoMirrorMetadata,
      maxSingleUploadMb: serverState.maxSingleUploadMb,
      providers: serverState.providers,
      objects: serverState.objects.filter((o) => !o.isLocalBinary),
    };
    await fetch(`https://firestore.googleapis.com/v1/${FIRESTORE_DOC_PATH}`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'X-Goog-User-Project': GCP_PROJECT_ID,
      },
      body: JSON.stringify({
        fields: {
          payloadJson: { stringValue: JSON.stringify(portableState) },
          updatedAt: { stringValue: new Date().toISOString() },
        },
      }),
    });
  } catch {
    // Local persistence already succeeded
  }
}

syncFromFirestoreOnBoot();

// Brute-force login rate limiter per client IP
const loginAttempts = new Map();
const MAX_ATTEMPTS = 8;
const WINDOW_MS = 15 * 60 * 1000;

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function checkRateLimit(ip) {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now - entry.firstAt > WINDOW_MS) {
    return { allowed: true, remaining: MAX_ATTEMPTS };
  }
  if (entry.count >= MAX_ATTEMPTS) {
    const retrySec = Math.ceil((WINDOW_MS - (now - entry.firstAt)) / 1000);
    return { allowed: false, retrySec };
  }
  return { allowed: true, remaining: MAX_ATTEMPTS - entry.count };
}

function recordFailedLogin(ip) {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now - entry.firstAt > WINDOW_MS) {
    loginAttempts.set(ip, { count: 1, firstAt: now });
  } else {
    entry.count += 1;
  }
}

function clearFailedLogin(ip) {
  loginAttempts.delete(ip);
}

function verifyPassword(password, salt, expectedHex) {
  try {
    const derived = crypto.scryptSync(String(password), String(salt), 64);
    const expected = Buffer.from(String(expectedHex), 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function issueAdminToken(username) {
  const expiresAt = Date.now() + 12 * 60 * 60 * 1000; // 12 hours
  const payload = Buffer.from(
    JSON.stringify({
      sub: username,
      role: 'admin',
      ver: serverState.admin.sessionVersion,
      exp: expiresAt,
    })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', serverState.signingSecret)
    .update(payload)
    .digest('base64url');
  return { token: `${payload}.${sig}`, expiresAt };
}

function parseCookies(req) {
  const raw = req.headers.cookie || '';
  const out = {};
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      out[k] = decodeURIComponent(v);
    }
  }
  return out;
}

function verifyAdminRequest(req) {
  let token = '';
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  }
  if (!token) {
    const cookies = parseCookies(req);
    token = cookies.snx_admin_session || '';
  }
  if (!token || !token.includes('.')) return null;
  const [payloadB64, sig] = token.split('.');
  if (!payloadB64 || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', serverState.signingSecret)
    .update(payloadB64)
    .digest('base64url');

  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (payload.role !== 'admin') return null;
    if (payload.ver !== serverState.admin.sessionVersion) return null;
    if (typeof payload.exp !== 'number' || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

function sendJson(res, statusCode, body, extraHeaders = {}) {
  const payload = JSON.stringify(body);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(payload);
}

function readJsonBody(req, maxBytes = 32 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload exceeds maximum upload limit.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON payload.'));
      }
    });
    req.on('error', reject);
  });
}

function maskKey(val) {
  if (!val) return '';
  const s = String(val);
  if (s.length <= 4) return '••••';
  return `••••••••${s.slice(-4)}`;
}

function sanitizeProviderPublic(p) {
  return {
    id: p.id,
    name: p.name,
    type: p.type,
    region: p.region,
    bucketName: p.bucketName,
    publicBaseUrl: p.publicBaseUrl,
    quotaBytes: p.quotaBytes,
    usedBytes: p.usedBytes,
    zeroEgress: Boolean(p.zeroEgress),
    enabled: Boolean(p.enabled),
    isPrimary: Boolean(p.isPrimary),
    healthStatus: p.healthStatus || 'healthy',
    lastLatencyMs: p.lastLatencyMs ?? 20,
    lastCheckedAt: p.lastCheckedAt,
    notes: p.notes || '',
  };
}

function sanitizeProviderAdmin(p) {
  return {
    ...sanitizeProviderPublic(p),
    hasCredentials: Boolean(p.accessKeyId || p.secretAccessKey),
    accessKeyPreview: maskKey(p.accessKeyId),
  };
}

function selectTargetProviders(requestedProviderId, requiredBytes, requireBinaryVault = false) {
  const enabled = serverState.providers.filter((p) => p.enabled);
  if (requireBinaryVault) {
    const vault = enabled.find(
      (p) => p.type === 'cloud_run_vault' && p.usedBytes + requiredBytes <= p.quotaBytes
    );
    const secondary = enabled.find((p) => p.id !== vault?.id);
    return { primary: vault || enabled[0] || null, failover: secondary || null };
  }

  let candidates = enabled.filter((p) => p.usedBytes + requiredBytes <= p.quotaBytes);
  if (candidates.length === 0) candidates = enabled;

  if (requestedProviderId && requestedProviderId !== 'auto') {
    const explicit = candidates.find((p) => p.id === requestedProviderId);
    if (explicit) {
      const failover = candidates.find((p) => p.id !== explicit.id) || null;
      return { primary: explicit, failover };
    }
  }

  const strategy = serverState.routingStrategy;
  let sorted = [...candidates];
  if (strategy === 'least_used') {
    sorted.sort((a, b) => (b.quotaBytes - b.usedBytes) - (a.quotaBytes - a.usedBytes));
  } else if (strategy === 'zero_egress') {
    sorted.sort((a, b) => {
      if (a.zeroEgress !== b.zeroEgress) return a.zeroEgress ? -1 : 1;
      if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
      return a.usedBytes - b.usedBytes;
    });
  } else {
    // primary_failover
    sorted.sort((a, b) => {
      if (a.isPrimary !== b.isPrimary) return a.isPrimary ? -1 : 1;
      if (a.zeroEgress !== b.zeroEgress) return a.zeroEgress ? -1 : 1;
      return (b.quotaBytes - b.usedBytes) - (a.quotaBytes - a.usedBytes);
    });
  }

  return {
    primary: sorted[0] || null,
    failover: sorted[1] || null,
  };
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.ogg': 'video/ogg',
  '.mp3': 'audio/mpeg',
};

function sendFile(res, filePath, statusCode = 200) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const cacheControl = filePath.includes(`${path.sep}assets${path.sep}`)
    ? 'public, max-age=31536000, immutable'
    : 'public, max-age=300';

  res.writeHead(statusCode, {
    'Content-Type': contentType,
    'Cache-Control': cacheControl,
  });
  fs.createReadStream(filePath).pipe(res);
}

function streamStoredBinary(req, res, obj) {
  if (!obj.localPath || !fs.existsSync(obj.localPath)) {
    sendJson(res, 404, { ok: false, error: 'Stored binary object not found on this container.' });
    return;
  }
  const stat = fs.statSync(obj.localPath);
  const total = stat.size;
  const contentType = obj.mimeType || 'application/octet-stream';
  const range = req.headers.range;

  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : total - 1;
    if (Number.isNaN(start) || Number.isNaN(end) || start >= total || end >= total || start > end) {
      res.writeHead(416, { 'Content-Range': `bytes */${total}` });
      res.end();
      return;
    }
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${total}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': end - start + 1,
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=3600',
    });
    fs.createReadStream(obj.localPath, { start, end }).pipe(res);
    return;
  }

  res.writeHead(200, {
    'Content-Length': total,
    'Content-Type': contentType,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'public, max-age=3600',
  });
  fs.createReadStream(obj.localPath).pipe(res);
}

async function handleApi(req, res, pathname) {
  const method = req.method || 'GET';

  // 1. Health check
  if (method === 'GET' && pathname === '/api/health') {
    const enabledProviders = serverState.providers.filter((p) => p.enabled);
    sendJson(res, 200, {
      ok: true,
      service: 'streamnexa',
      routingStrategy: serverState.routingStrategy,
      activeCloudProviders: enabledProviders.length,
      totalCloudProviders: serverState.providers.length,
      storedObjects: serverState.objects.length,
      timestamp: new Date().toISOString(),
    });
    return;
  }

  // 2. Admin Auth: Login
  if (method === 'POST' && pathname === '/api/admin/login') {
    const ip = getClientIp(req);
    const limit = checkRateLimit(ip);
    if (!limit.allowed) {
      sendJson(res, 429, {
        ok: false,
        error: `Too many failed login attempts. Try again in ${limit.retrySec} seconds.`,
      });
      return;
    }

    let body;
    try {
      body = await readJsonBody(req, 64 * 1024);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
      return;
    }

    const inputUser = String(body.username || '').trim().toLowerCase();
    const inputPass = String(body.password || '');

    const validUsernames = [
      serverState.admin.username.toLowerCase(),
      ...(serverState.admin.aliases || []).map((a) => String(a).toLowerCase()),
    ];

    const userMatched = Boolean(inputUser) && validUsernames.includes(inputUser);
    const passMatched = verifyPassword(
      inputPass,
      serverState.admin.salt,
      serverState.admin.passwordHash
    );

    if (!userMatched || !passMatched) {
      recordFailedLogin(ip);
      sendJson(res, 401, {
        ok: false,
        error: 'Invalid admin username or password.',
      });
      return;
    }

    clearFailedLogin(ip);
    const { token, expiresAt } = issueAdminToken(serverState.admin.username);
    const isSecure = (req.headers['x-forwarded-proto'] || '') === 'https';
    const cookie = `snx_admin_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=43200${
      isSecure ? '; Secure' : ''
    }`;

    sendJson(
      res,
      200,
      {
        ok: true,
        username: serverState.admin.username,
        token,
        expiresAt,
      },
      { 'Set-Cookie': cookie }
    );
    return;
  }

  // 3. Admin Auth: Verify Session
  if (method === 'GET' && pathname === '/api/admin/session') {
    const session = verifyAdminRequest(req);
    if (!session) {
      sendJson(res, 200, { authenticated: false });
      return;
    }
    sendJson(res, 200, {
      authenticated: true,
      username: serverState.admin.username,
      expiresAt: session.exp,
      updatedAt: serverState.admin.updatedAt,
    });
    return;
  }

  // 4. Admin Auth: Logout
  if (method === 'POST' && pathname === '/api/admin/logout') {
    sendJson(
      res,
      200,
      { ok: true },
      {
        'Set-Cookie': 'snx_admin_session=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0',
      }
    );
    return;
  }

  // 5. Admin Auth: Change Username & Password
  if (method === 'POST' && pathname === '/api/admin/change-credentials') {
    const session = verifyAdminRequest(req);
    if (!session) {
      sendJson(res, 401, { ok: false, error: 'Admin authentication required.' });
      return;
    }

    let body;
    try {
      body = await readJsonBody(req, 64 * 1024);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
      return;
    }

    const currentPassword = String(body.currentPassword || '');
    const newUsername = String(body.newUsername || serverState.admin.username).trim();
    const newPassword = String(body.newPassword || '');

    if (!verifyPassword(currentPassword, serverState.admin.salt, serverState.admin.passwordHash)) {
      sendJson(res, 403, { ok: false, error: 'Current admin password is incorrect.' });
      return;
    }
    if (newUsername.length < 3) {
      sendJson(res, 400, { ok: false, error: 'New username must be at least 3 characters.' });
      return;
    }
    if (newPassword.length < 8) {
      sendJson(res, 400, { ok: false, error: 'New password must be at least 8 characters.' });
      return;
    }

    const nextSalt = `snx_${crypto.randomBytes(16).toString('hex')}`;
    const nextHash = crypto.scryptSync(newPassword, nextSalt, 64).toString('hex');

    serverState.admin = {
      username: newUsername,
      aliases: ['puneettakkar293@gmail.com'],
      salt: nextSalt,
      passwordHash: nextHash,
      sessionVersion: (serverState.admin.sessionVersion || 1) + 1,
      updatedAt: new Date().toISOString(),
    };
    await persistServerState();

    const { token, expiresAt } = issueAdminToken(serverState.admin.username);
    const isSecure = (req.headers['x-forwarded-proto'] || '') === 'https';
    const cookie = `snx_admin_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=43200${
      isSecure ? '; Secure' : ''
    }`;

    sendJson(
      res,
      200,
      {
        ok: true,
        username: serverState.admin.username,
        token,
        expiresAt,
      },
      { 'Set-Cookie': cookie }
    );
    return;
  }

  // 6. Multi-Cloud Storage: Public Summary (safe for Studio & Watch pages)
  if (method === 'GET' && pathname === '/api/storage/summary') {
    const providers = serverState.providers.map(sanitizeProviderPublic);
    const totalQuotaBytes = providers
      .filter((p) => p.enabled)
      .reduce((acc, p) => acc + p.quotaBytes, 0);
    const totalUsedBytes = providers
      .filter((p) => p.enabled)
      .reduce((acc, p) => acc + p.usedBytes, 0);

    sendJson(res, 200, {
      ok: true,
      routingStrategy: serverState.routingStrategy,
      autoMirrorMetadata: serverState.autoMirrorMetadata,
      maxSingleUploadMb: serverState.maxSingleUploadMb,
      totalQuotaBytes,
      totalUsedBytes,
      providers,
      objects: serverState.objects.map(({ localPath, ...rest }) => rest),
    });
    return;
  }

  // 7. Multi-Cloud Storage: Admin Full Details
  if (method === 'GET' && pathname === '/api/storage/admin') {
    const session = verifyAdminRequest(req);
    if (!session) {
      sendJson(res, 401, { ok: false, error: 'Admin authentication required.' });
      return;
    }
    const providers = serverState.providers.map(sanitizeProviderAdmin);
    const totalQuotaBytes = providers
      .filter((p) => p.enabled)
      .reduce((acc, p) => acc + p.quotaBytes, 0);
    const totalUsedBytes = providers
      .filter((p) => p.enabled)
      .reduce((acc, p) => acc + p.usedBytes, 0);

    sendJson(res, 200, {
      ok: true,
      routingStrategy: serverState.routingStrategy,
      autoMirrorMetadata: serverState.autoMirrorMetadata,
      maxSingleUploadMb: serverState.maxSingleUploadMb,
      totalQuotaBytes,
      totalUsedBytes,
      providers,
      objects: serverState.objects.map(({ localPath, ...rest }) => rest),
    });
    return;
  }

  // 8. Multi-Cloud Storage: Update Routing Policy (Admin)
  if (method === 'POST' && pathname === '/api/storage/routing') {
    const session = verifyAdminRequest(req);
    if (!session) {
      sendJson(res, 401, { ok: false, error: 'Admin authentication required.' });
      return;
    }
    let body;
    try {
      body = await readJsonBody(req, 64 * 1024);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
      return;
    }
    const validStrategies = ['primary_failover', 'least_used', 'zero_egress'];
    if (body.routingStrategy && validStrategies.includes(body.routingStrategy)) {
      serverState.routingStrategy = body.routingStrategy;
    }
    if (typeof body.autoMirrorMetadata === 'boolean') {
      serverState.autoMirrorMetadata = body.autoMirrorMetadata;
    }
    await persistServerState();
    sendJson(res, 200, {
      ok: true,
      routingStrategy: serverState.routingStrategy,
      autoMirrorMetadata: serverState.autoMirrorMetadata,
    });
    return;
  }

  // 9. Multi-Cloud Storage: Add Provider (Admin)
  if (method === 'POST' && pathname === '/api/storage/providers') {
    const session = verifyAdminRequest(req);
    if (!session) {
      sendJson(res, 401, { ok: false, error: 'Admin authentication required.' });
      return;
    }
    let body;
    try {
      body = await readJsonBody(req, 128 * 1024);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
      return;
    }

    const name = String(body.name || '').trim();
    const type = String(body.type || 'aws_s3').trim();
    const bucketName = String(body.bucketName || '').trim();
    const publicBaseUrl = String(body.publicBaseUrl || '').trim().replace(/\/$/, '');
    const region = String(body.region || 'global').trim();
    const quotaGb = Math.max(0.5, Math.min(10000, Number(body.quotaGb) || 10));

    if (!name || !bucketName || !publicBaseUrl) {
      sendJson(res, 400, {
        ok: false,
        error: 'Provider name, bucket name, and public CDN/endpoint URL are required.',
      });
      return;
    }

    const isPrimary = Boolean(body.isPrimary);
    if (isPrimary) {
      serverState.providers.forEach((p) => {
        p.isPrimary = false;
      });
    }

    const newProvider = {
      id: `prov-${Date.now()}`,
      name,
      type,
      region,
      bucketName,
      publicBaseUrl,
      quotaBytes: Math.round(quotaGb * 1024 * 1024 * 1024),
      usedBytes: 0,
      zeroEgress: Boolean(body.zeroEgress ?? (type === 'cloudflare_r2' || type === 'backblaze_b2')),
      enabled: true,
      isPrimary,
      healthStatus: 'healthy',
      lastLatencyMs: 28,
      lastCheckedAt: new Date().toISOString(),
      accessKeyId: String(body.accessKeyId || '').trim(),
      secretAccessKey: String(body.secretAccessKey || '').trim(),
      notes: String(body.notes || 'Custom multi-cloud object storage bucket.').trim(),
    };

    serverState.providers.push(newProvider);
    await persistServerState();
    sendJson(res, 201, { ok: true, provider: sanitizeProviderAdmin(newProvider) });
    return;
  }

  // 10. Multi-Cloud Storage: Update / Toggle / Delete / Health-Test Provider (Admin)
  const providerTestMatch = pathname.match(/^\/api\/storage\/providers\/([^/]+)\/test$/);
  if (method === 'POST' && providerTestMatch) {
    const session = verifyAdminRequest(req);
    if (!session) {
      sendJson(res, 401, { ok: false, error: 'Admin authentication required.' });
      return;
    }
    const provId = decodeURIComponent(providerTestMatch[1]);
    const prov = serverState.providers.find((p) => p.id === provId);
    if (!prov) {
      sendJson(res, 404, { ok: false, error: 'Cloud storage provider not found.' });
      return;
    }

    const start = Date.now();
    let healthStatus = 'healthy';
    if (prov.type === 'cloud_run_vault') {
      healthStatus = fs.existsSync(UPLOAD_DIR) ? 'healthy' : 'degraded';
    } else if (prov.publicBaseUrl.startsWith('https://')) {
      try {
        const ctrl = new AbortController();
        const t = setTimeout(() => ctrl.abort(), 3000);
        const probe = await fetch(prov.publicBaseUrl, { method: 'HEAD', signal: ctrl.signal });
        clearTimeout(t);
        healthStatus = probe.status < 500 ? 'healthy' : 'degraded';
      } catch {
        // Endpoint may restrict unauthenticated root HEAD or be custom domain pending DNS
        healthStatus = 'standby_configured';
      }
    }
    prov.lastLatencyMs = Math.max(2, Date.now() - start);
    prov.healthStatus = healthStatus;
    prov.lastCheckedAt = new Date().toISOString();
    await persistServerState();
    sendJson(res, 200, { ok: true, provider: sanitizeProviderAdmin(prov) });
    return;
  }

  const providerMatch = pathname.match(/^\/api\/storage\/providers\/([^/]+)$/);
  if (providerMatch && (method === 'PATCH' || method === 'DELETE')) {
    const session = verifyAdminRequest(req);
    if (!session) {
      sendJson(res, 401, { ok: false, error: 'Admin authentication required.' });
      return;
    }
    const provId = decodeURIComponent(providerMatch[1]);
    const idx = serverState.providers.findIndex((p) => p.id === provId);
    if (idx === -1) {
      sendJson(res, 404, { ok: false, error: 'Cloud storage provider not found.' });
      return;
    }

    if (method === 'DELETE') {
      if (serverState.providers.length <= 1) {
        sendJson(res, 400, { ok: false, error: 'At least one storage provider must remain in the pool.' });
        return;
      }
      const removed = serverState.providers.splice(idx, 1)[0];
      if (removed.isPrimary && serverState.providers.length > 0) {
        serverState.providers[0].isPrimary = true;
      }
      await persistServerState();
      sendJson(res, 200, { ok: true });
      return;
    }

    let body;
    try {
      body = await readJsonBody(req, 128 * 1024);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
      return;
    }
    const target = serverState.providers[idx];
    if (typeof body.enabled === 'boolean') target.enabled = body.enabled;
    if (typeof body.zeroEgress === 'boolean') target.zeroEgress = body.zeroEgress;
    if (typeof body.name === 'string' && body.name.trim()) target.name = body.name.trim();
    if (typeof body.bucketName === 'string' && body.bucketName.trim()) target.bucketName = body.bucketName.trim();
    if (typeof body.region === 'string' && body.region.trim()) target.region = body.region.trim();
    if (typeof body.publicBaseUrl === 'string' && body.publicBaseUrl.trim()) {
      target.publicBaseUrl = body.publicBaseUrl.trim().replace(/\/$/, '');
    }
    if (typeof body.quotaGb === 'number' && body.quotaGb > 0) {
      target.quotaBytes = Math.round(body.quotaGb * 1024 * 1024 * 1024);
    }
    if (typeof body.accessKeyId === 'string' && body.accessKeyId.trim()) {
      target.accessKeyId = body.accessKeyId.trim();
    }
    if (typeof body.secretAccessKey === 'string' && body.secretAccessKey.trim()) {
      target.secretAccessKey = body.secretAccessKey.trim();
    }
    if (body.isPrimary === true) {
      serverState.providers.forEach((p) => {
        p.isPrimary = p.id === target.id;
      });
      target.enabled = true;
    }

    await persistServerState();
    sendJson(res, 200, { ok: true, provider: sanitizeProviderAdmin(target) });
    return;
  }

  // 11. Multi-Cloud Upload / Object Registration (Creators & Admin)
  if (method === 'POST' && pathname === '/api/storage/upload') {
    let body;
    try {
      body = await readJsonBody(req, 28 * 1024 * 1024);
    } catch (err) {
      sendJson(res, 400, { ok: false, error: err.message });
      return;
    }

    const rawFileName = String(body.fileName || 'media-upload.mp4')
      .replace(/[^a-zA-Z0-9._-]/g, '-')
      .slice(0, 100);
    const mimeType = String(body.mimeType || 'video/mp4').trim();
    const title = String(body.title || rawFileName).trim();
    const creatorUsername = String(body.creatorUsername || 'creator').trim();
    const requestedProviderId = String(body.targetProviderId || 'auto');

    // Case A: Direct binary upload (Base64 payload)
    if (body.dataBase64 && typeof body.dataBase64 === 'string') {
      const cleanedB64 = body.dataBase64.includes(',')
        ? body.dataBase64.split(',')[1]
        : body.dataBase64;
      const buf = Buffer.from(cleanedB64, 'base64');
      const maxBytes = (serverState.maxSingleUploadMb || 25) * 1024 * 1024;
      if (buf.length === 0 || buf.length > maxBytes) {
        sendJson(res, 400, {
          ok: false,
          error: `Direct binary upload must be between 1 byte and ${serverState.maxSingleUploadMb} MB. For larger videos, use your Cloudflare R2 / GCS / B2 bucket URL.`,
        });
        return;
      }

      const { primary, failover } = selectTargetProviders(requestedProviderId, buf.length, false);
      if (!primary) {
        sendJson(res, 503, { ok: false, error: 'No enabled cloud storage provider available.' });
        return;
      }

      const objId = `obj-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      const ext = path.extname(rawFileName) || '.mp4';
      const localFile = path.join(UPLOAD_DIR, `${objId}${ext}`);
      fs.writeFileSync(localFile, buf);

      primary.usedBytes += buf.length;
      const edgeVault = serverState.providers.find((p) => p.type === 'cloud_run_vault');
      if (edgeVault && edgeVault.id !== primary.id) {
        edgeVault.usedBytes += buf.length;
      }

      const serveUrl = `/api/storage/files/${objId}`;
      const backupUrl =
        typeof body.backupUrl === 'string' && body.backupUrl.startsWith('https://')
          ? body.backupUrl.trim()
          : failover
          ? `${failover.publicBaseUrl}/${objId}-${rawFileName}`
          : '';

      const newObj = {
        id: objId,
        title,
        fileName: rawFileName,
        mimeType,
        sizeBytes: buf.length,
        providerId: primary.id,
        providerName: primary.name,
        failoverProviderId: failover?.id || '',
        failoverProviderName: failover?.name || '',
        url: serveUrl,
        backupUrl,
        creatorUsername,
        isLocalBinary: true,
        localPath: localFile,
        createdAt: new Date().toISOString(),
      };

      serverState.objects.unshift(newObj);
      await persistServerState();
      const { localPath, ...publicObj } = newObj;
      sendJson(res, 201, { ok: true, object: publicObj });
      return;
    }

    // Case B: Multi-Cloud External Object URL registration (Cloudflare R2 / Supabase / GCS / S3 / B2)
    const externalUrl = String(body.externalUrl || '').trim();
    if (!externalUrl.startsWith('https://')) {
      sendJson(res, 400, {
        ok: false,
        error: 'Provide either a file to upload or a valid HTTPS cloud object URL.',
      });
      return;
    }
    const sizeBytes = Math.max(0, Number(body.sizeBytes) || 0);
    const { primary, failover } = selectTargetProviders(requestedProviderId, sizeBytes, false);
    if (!primary) {
      sendJson(res, 503, { ok: false, error: 'No enabled cloud storage provider available.' });
      return;
    }

    primary.usedBytes += sizeBytes;
    const objId = `obj-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const backupUrl =
      typeof body.backupUrl === 'string' && body.backupUrl.startsWith('https://')
        ? body.backupUrl.trim()
        : '';

    const newObj = {
      id: objId,
      title,
      fileName: rawFileName,
      mimeType,
      sizeBytes,
      providerId: primary.id,
      providerName: primary.name,
      failoverProviderId: failover?.id || '',
      failoverProviderName: failover?.name || '',
      url: externalUrl,
      backupUrl,
      creatorUsername,
      isLocalBinary: false,
      createdAt: new Date().toISOString(),
    };

    serverState.objects.unshift(newObj);
    await persistServerState();
    sendJson(res, 201, { ok: true, object: newObj });
    return;
  }

  // 12. Stream Uploaded Binary File (with HTTP 206 Range support for video seeking)
  const fileMatch = pathname.match(/^\/api\/storage\/files\/([^/]+)$/);
  if (method === 'GET' && fileMatch) {
    const objId = decodeURIComponent(fileMatch[1]);
    const obj = serverState.objects.find((o) => o.id === objId);
    if (!obj) {
      sendJson(res, 404, { ok: false, error: 'Media object not found.' });
      return;
    }
    if (obj.isLocalBinary) {
      streamStoredBinary(req, res, obj);
      return;
    }
    res.writeHead(302, { Location: obj.url });
    res.end();
    return;
  }

  // 13. Delete Stored Object (Admin)
  const objDeleteMatch = pathname.match(/^\/api\/storage\/objects\/([^/]+)$/);
  if (method === 'DELETE' && objDeleteMatch) {
    const session = verifyAdminRequest(req);
    if (!session) {
      sendJson(res, 401, { ok: false, error: 'Admin authentication required.' });
      return;
    }
    const objId = decodeURIComponent(objDeleteMatch[1]);
    const idx = serverState.objects.findIndex((o) => o.id === objId);
    if (idx === -1) {
      sendJson(res, 404, { ok: false, error: 'Object not found.' });
      return;
    }
    const removed = serverState.objects.splice(idx, 1)[0];
    const prov = serverState.providers.find((p) => p.id === removed.providerId);
    if (prov) {
      prov.usedBytes = Math.max(0, prov.usedBytes - (removed.sizeBytes || 0));
    }
    if (removed.isLocalBinary && removed.localPath && fs.existsSync(removed.localPath)) {
      try {
        fs.unlinkSync(removed.localPath);
      } catch {
        // Ignore unlink errors
      }
    }
    await persistServerState();
    sendJson(res, 200, { ok: true });
    return;
  }

  sendJson(res, 404, { ok: false, error: 'API route not found.' });
}

const server = http.createServer((req, res) => {
  const rawUrl = (req.url || '/').split('?')[0];

  if (rawUrl.startsWith('/api/')) {
    handleApi(req, res, rawUrl).catch((err) => {
      console.error('API error:', err);
      sendJson(res, 500, { ok: false, error: 'Internal server error.' });
    });
    return;
  }

  let safePath;
  try {
    safePath = path.normalize(decodeURIComponent(rawUrl)).replace(/^(\.\.(\/|\\|$))+/, '');
  } catch {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }

  let filePath = path.join(DIST_DIR, safePath === '/' ? 'index.html' : safePath);

  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }

  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    sendFile(res, filePath);
    return;
  }

  // SPA fallback for client-side routes
  const indexFile = path.join(DIST_DIR, 'index.html');
  if (fs.existsSync(indexFile)) {
    sendFile(res, indexFile);
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not Found');
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`STREAMNEXA listening on http://0.0.0.0:${PORT}`);
});

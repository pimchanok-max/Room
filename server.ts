import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { ROOMS, SLOTS, buildBookingKey } from './src/constants/rooms.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_BU_AI_BASE_URL = 'https://model.bu.ac.th/v1';
const DEFAULT_BU_AI_MODEL = 'bu-nai/gemma-4-31b-it';
const FIREBASE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
const ALLOWED_EMAIL_DOMAINS = ['bu.ac.th', 'bu.net'];

interface VerifiedFirebaseUser {
  uid: string;
  email: string;
}

interface AuthenticatedRequest extends Request {
  firebaseUser?: VerifiedFirebaseUser;
}

function loadAppletProjectId(): string {
  try {
    const configPath = path.join(__dirname, 'firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw) as { projectId?: unknown };
    return typeof parsed.projectId === 'string' ? parsed.projectId.trim() : '';
  } catch {
    return '';
  }
}

const FIREBASE_PROJECT_ID =
  (process.env.VITE_FIREBASE_PROJECT_ID || '').trim() || loadAppletProjectId();

let cachedCerts: Record<string, string> | null = null;
let cachedCertsExpiresAt = 0;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (cachedCerts && now < cachedCertsExpiresAt) {
    return cachedCerts;
  }

  const response = await fetch(FIREBASE_CERTS_URL, {
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    throw new Error(`Unable to fetch Firebase public certificates (${response.status})`);
  }

  const cacheControl = response.headers.get('cache-control') || '';
  const maxAgeMatch = /max-age=(\d+)/i.exec(cacheControl);
  const maxAgeSeconds = maxAgeMatch ? Number.parseInt(maxAgeMatch[1], 10) : 3600;

  const certs = (await response.json()) as Record<string, string>;
  cachedCerts = certs;
  cachedCertsExpiresAt = now + Math.max(60, maxAgeSeconds) * 1000;
  return certs;
}

function decodeBase64UrlJson<T>(segment: string): T {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
  return JSON.parse(Buffer.from(padded, 'base64').toString('utf8')) as T;
}

function decodeBase64UrlBuffer(segment: string): Buffer {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
  return Buffer.from(padded, 'base64');
}

function isAllowedEmail(email: string): boolean {
  const parts = email.trim().toLowerCase().split('@');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return false;
  return ALLOWED_EMAIL_DOMAINS.includes(parts[1]);
}

async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseUser> {
  if (!FIREBASE_PROJECT_ID) {
    throw new Error('Firebase project ID is not configured on the server');
  }

  const segments = idToken.split('.');
  if (segments.length !== 3) {
    throw new Error('Invalid Firebase ID token format');
  }

  const [headerB64, payloadB64, signatureB64] = segments;
  const header = decodeBase64UrlJson<{ alg?: unknown; kid?: unknown }>(headerB64);
  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    throw new Error('Unsupported token algorithm or missing key ID');
  }

  const certs = await getFirebasePublicCerts();
  const certPem = certs[header.kid];
  if (!certPem) {
    throw new Error('Unknown signing certificate');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  const signature = decodeBase64UrlBuffer(signatureB64);
  if (!verifier.verify(certPem, signature)) {
    throw new Error('Invalid token signature');
  }

  const payload = decodeBase64UrlJson<{
    aud?: unknown;
    iss?: unknown;
    sub?: unknown;
    exp?: unknown;
    iat?: unknown;
    auth_time?: unknown;
    email?: unknown;
    email_verified?: unknown;
  }>(payloadB64);

  const nowSec = Math.floor(Date.now() / 1000);
  const expectedIssuer = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;

  if (payload.aud !== FIREBASE_PROJECT_ID || payload.iss !== expectedIssuer) {
    throw new Error('Token project mismatch');
  }
  if (typeof payload.sub !== 'string' || !payload.sub) {
    throw new Error('Missing token subject');
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    throw new Error('Token expired');
  }
  if (typeof payload.iat !== 'number' || payload.iat > nowSec + 300) {
    throw new Error('Token issued in the future');
  }
  if (typeof payload.auth_time === 'number' && payload.auth_time > nowSec + 300) {
    throw new Error('Invalid auth_time');
  }
  if (payload.email_verified !== true || typeof payload.email !== 'string') {
    throw new Error('Email is not verified');
  }
  if (!isAllowedEmail(payload.email)) {
    throw new Error('Email domain is not authorized');
  }

  return {
    uid: payload.sub,
    email: payload.email.trim().toLowerCase(),
  };
}

async function requireAuthorizedUser(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(authHeader);
  if (!match) {
    res.status(401).json({
      error: 'กรุณาเข้าสู่ระบบด้วยบัญชีมหาวิทยาลัยกรุงเทพก่อนใช้งานผู้ช่วยแนะนำห้อง',
      code: 'UNAUTHENTICATED',
    });
    return;
  }

  try {
    req.firebaseUser = await verifyFirebaseIdToken(match[1].trim());
    next();
  } catch {
    res.status(401).json({
      error: 'เซสชันการเข้าสู่ระบบไม่ถูกต้องหรือหมดอายุ กรุณาเข้าสู่ระบบใหม่อีกครั้ง',
      code: 'INVALID_TOKEN',
    });
  }
}

function resolveSafeAiBaseUrl(): string {
  const configured = (process.env.BU_AI_BASE_URL || '').trim();
  const candidate = configured || DEFAULT_BU_AI_BASE_URL;

  try {
    const parsed = new URL(candidate);
    const host = parsed.hostname.toLowerCase();
    const isPrivateHost =
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '169.254.169.254' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host);

    if (parsed.protocol !== 'https:' || isPrivateHost) {
      return DEFAULT_BU_AI_BASE_URL;
    }
    return parsed.toString().replace(/\/$/, '');
  } catch {
    return DEFAULT_BU_AI_BASE_URL;
  }
}

function sanitizeBookerName(value: unknown): string {
  if (typeof value !== 'string') return 'ผู้จอง';
  const cleaned = value.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 80);
  return cleaned || 'ผู้จอง';
}

function buildAvailabilitySummary(
  bookingDate: string,
  bookingsByKey: Record<string, { ownerName?: unknown }>
): string {
  return ROOMS.map((room) => {
    const slotTexts = SLOTS.map((slot) => {
      const key = buildBookingKey(room.id, bookingDate, slot.id);
      const existing = bookingsByKey[key];
      if (existing) {
        return `- ${slot.label} (${slot.timeRange}): ไม่ว่าง (จองโดย ${sanitizeBookerName(existing.ownerName)})`;
      }
      return `- ${slot.label} (${slot.timeRange}): ว่าง`;
    }).join('\n');

    const equipmentText = Array.isArray(room.equipment) ? room.equipment.join(', ') : '';
    return `${room.name} (รองรับ ${room.capacity} คน, ประเภท: ${room.type}, อุปกรณ์: ${equipmentText})\n${slotTexts}`;
  }).join('\n\n');
}

async function startServer(): Promise<void> {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '64kb' }));

  app.get('/api/ai/status', requireAuthorizedUser, (_req: AuthenticatedRequest, res: Response) => {
    const configured = Boolean((process.env.BU_AI_API_KEY || '').trim());
    const model = (process.env.BU_AI_MODEL || '').trim() || DEFAULT_BU_AI_MODEL;
    res.json({ configured, model });
  });

  app.post(
    '/api/ai/recommend-room',
    requireAuthorizedUser,
    async (req: AuthenticatedRequest, res: Response) => {
      const apiKey = (process.env.BU_AI_API_KEY || '').trim();
      if (!apiKey) {
        res.status(503).json({
          error:
            'ยังไม่ได้ตั้งค่า BU_AI_API_KEY ใน Settings → Secrets ของ AI Studio จึงยังไม่สามารถเชื่อมต่อ BU AI ได้',
          code: 'MISSING_API_KEY',
        });
        return;
      }

      const body = req.body as {
        userPrompt?: unknown;
        date?: unknown;
        bookings?: unknown;
      };

      const userPrompt =
        typeof body?.userPrompt === 'string' ? body.userPrompt.trim().slice(0, 1000) : '';
      const bookingDate = typeof body?.date === 'string' ? body.date.trim() : '';

      if (!userPrompt) {
        res.status(400).json({
          error: 'กรุณาระบุความต้องการใช้ห้อง เช่น จำนวนผู้เข้าร่วม กิจกรรม หรือช่วงเวลาที่ต้องการ',
          code: 'INVALID_PROMPT',
        });
        return;
      }

      if (!/^\d{4}-\d{2}-\d{2}$/.test(bookingDate)) {
        res.status(400).json({
          error: 'รูปแบบวันที่ไม่ถูกต้อง (ต้องเป็น YYYY-MM-DD)',
          code: 'INVALID_DATE',
        });
        return;
      }

      const rawBookings =
        body?.bookings && typeof body.bookings === 'object' && !Array.isArray(body.bookings)
          ? (body.bookings as Record<string, { ownerName?: unknown }>)
          : {};

      const availabilitySummary = buildAvailabilitySummary(bookingDate, rawBookings);
      const systemPrompt = `คุณคือผู้ช่วยอัจฉริยะประจำคณะ BUSEM มหาวิทยาลัยกรุงเทพ ช่วยแนะนำห้องที่เหมาะสมและว่างอยู่สำหรับวันที่ ${bookingDate} จากข้อมูลสถานะห้องต่อไปนี้:\n\n${availabilitySummary}\n\nตอบเป็นภาษาไทยที่สุภาพ กระชับ ชัดเจน และแนะนำเฉพาะห้องที่ยังว่างอยู่ในช่วงเวลาที่เหมาะสม`;

      const baseURL = resolveSafeAiBaseUrl();
      const model = (process.env.BU_AI_MODEL || '').trim() || DEFAULT_BU_AI_MODEL;

      try {
        const aiResponse = await fetch(`${baseURL}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
            temperature: 0.4,
          }),
          signal: AbortSignal.timeout(30000),
        });

        if (!aiResponse.ok) {
          const status = aiResponse.status;
          if (status === 401 || status === 403) {
            res.status(502).json({
              error:
                'API Key สำหรับ BU AI (BU_AI_API_KEY) ไม่ถูกต้องหรือไม่มีสิทธิ์ใช้งาน กรุณาตรวจสอบค่าใน Settings → Secrets',
              code: 'UPSTREAM_AUTH_ERROR',
            });
            return;
          }

          res.status(502).json({
            error: `ไม่สามารถรับคำตอบจาก BU AI Endpoint ได้ในขณะนี้ (HTTP ${status})`,
            code: 'UPSTREAM_ERROR',
          });
          return;
        }

        const data = (await aiResponse.json()) as {
          choices?: Array<{ message?: { content?: unknown } }>;
        };
        const content =
          typeof data?.choices?.[0]?.message?.content === 'string'
            ? data.choices[0].message.content.trim()
            : '';

        if (!content) {
          res.status(502).json({
            error: 'BU AI ไม่ได้ส่งข้อความคำแนะนำกลับมา กรุณาลองใหม่อีกครั้ง',
            code: 'EMPTY_RESPONSE',
          });
          return;
        }

        res.json({ recommendation: content, model });
      } catch (error) {
        const isTimeout =
          error instanceof Error && (error.name === 'TimeoutError' || error.name === 'AbortError');
        res.status(504).json({
          error: isTimeout
            ? 'การเชื่อมต่อ BU AI ใช้เวลานานเกินกำหนด กรุณาลองใหม่อีกครั้ง'
            : 'ไม่สามารถเชื่อมต่อ BU AI Endpoint ได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง',
          code: isTimeout ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_NETWORK_ERROR',
        });
      }
    }
  );

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.join(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*path}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`BUSEM Room Booking server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err instanceof Error ? err.message : String(err));
  process.exit(1);
});

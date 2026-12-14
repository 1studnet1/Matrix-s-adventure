import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { DevTelemetryEvent } from '../src/shared/types';

interface StoredAuth {
  salt: string;
  hash: string;
}

const MAX_EVENTS = 1500;
const events: DevTelemetryEvent[] = [];
const activeTokens = new Map<string, number>(); // token -> expiresAt
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

const AUTH_FILE = path.resolve(process.cwd(), '.dev-auth.json');
let claimedAuth: StoredAuth | null = null;

try {
  if (fs.existsSync(AUTH_FILE)) {
    const raw = JSON.parse(fs.readFileSync(AUTH_FILE, 'utf8')) as StoredAuth;
    if (raw?.salt && raw?.hash) {
      claimedAuth = raw;
    }
  }
} catch {
  claimedAuth = null;
}

function hashPasscode(passcode: string, saltHex: string): string {
  return crypto.scryptSync(passcode, saltHex, 64).toString('hex');
}

function verifyHash(passcode: string, stored: StoredAuth): boolean {
  const derived = Buffer.from(hashPasscode(passcode, stored.salt), 'hex');
  const target = Buffer.from(stored.hash, 'hex');
  if (derived.length !== target.length) return false;
  return crypto.timingSafeEqual(derived, target);
}

export function getDevAuthStatus(): {
  configuredViaEnv: boolean;
  claimed: boolean;
} {
  const envCode = (process.env.DEVELOPER_PASSCODE ?? '').trim();
  return {
    configuredViaEnv: envCode.length > 0,
    claimed: claimedAuth !== null,
  };
}

export function claimDeveloperPasscode(passcode: string): {
  ok: boolean;
  error?: string;
  token?: string;
} {
  const envCode = (process.env.DEVELOPER_PASSCODE ?? '').trim();
  if (envCode.length > 0) {
    return { ok: false, error: 'Developer passcode is configured via environment secrets.' };
  }
  if (claimedAuth !== null) {
    return { ok: false, error: 'Developer passcode has already been claimed.' };
  }
  const trimmed = passcode.trim();
  if (trimmed.length < 6) {
    return { ok: false, error: 'Passcode must be at least 6 characters.' };
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPasscode(trimmed, salt);
  claimedAuth = { salt, hash };
  try {
    fs.writeFileSync(AUTH_FILE, JSON.stringify(claimedAuth), { mode: 0o600 });
  } catch {
    // Keep in-memory if filesystem write is restricted
  }

  const token = issueToken();
  return { ok: true, token };
}

export function loginDeveloper(passcode: string): {
  ok: boolean;
  error?: string;
  token?: string;
} {
  const trimmed = passcode.trim();
  const envCode = (process.env.DEVELOPER_PASSCODE ?? '').trim();

  if (envCode.length > 0) {
    const a = Buffer.from(trimmed);
    const b = Buffer.from(envCode);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return { ok: false, error: 'Invalid developer passcode.' };
    }
    return { ok: true, token: issueToken() };
  }

  if (!claimedAuth) {
    return { ok: false, error: 'Developer passcode has not been set up yet.' };
  }
  if (!verifyHash(trimmed, claimedAuth)) {
    return { ok: false, error: 'Invalid developer passcode.' };
  }
  return { ok: true, token: issueToken() };
}

function issueToken(): string {
  const token = crypto.randomBytes(32).toString('hex');
  activeTokens.set(token, Date.now() + TOKEN_TTL_MS);
  return token;
}

export function verifyBearerToken(authHeader?: string): boolean {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  const exp = activeTokens.get(token);
  if (!exp) return false;
  if (Date.now() > exp) {
    activeTokens.delete(token);
    return false;
  }
  return true;
}

export function recordDevEvent(
  event: Omit<DevTelemetryEvent, 'id' | 'timestamp'>,
): void {
  events.unshift({
    ...event,
    id: crypto.randomUUID(),
    timestamp: Date.now(),
  });
  if (events.length > MAX_EVENTS) {
    events.length = MAX_EVENTS;
  }
}

export function getDevTelemetry(): DevTelemetryEvent[] {
  return events;
}

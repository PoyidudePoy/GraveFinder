// Admin authentication helpers: salted password hashing, expiring tokens, login throttling.
// Everything lives in this one file and uses only Node's built-in crypto.
const crypto = require('crypto');

// ---- Passwords ------------------------------------------------------------
// New hashes look like "scrypt$<salt>$<hash>". Older rows are unsalted SHA-256 (64 hex chars);
// verifyPassword still accepts them and reports needsUpgrade so the caller can re-hash on login.
const SCRYPT = { N: 16384, r: 8, p: 1 };

const hashPassword = (password) => {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64, SCRYPT).toString('hex');
  return `scrypt$${salt}$${hash}`;
};

const safeEqual = (a, b) => a.length === b.length && crypto.timingSafeEqual(a, b);

const verifyPassword = (password, stored) => {
  if (typeof stored !== 'string') return { ok: false };
  if (stored.startsWith('scrypt$')) {
    const [, salt, hash] = stored.split('$');
    const expected = Buffer.from(hash, 'hex');
    const actual = crypto.scryptSync(String(password), salt, expected.length, SCRYPT);
    return { ok: safeEqual(actual, expected), needsUpgrade: false };
  }
  const legacy = crypto.createHash('sha256').update(String(password)).digest('hex');
  return { ok: safeEqual(Buffer.from(legacy), Buffer.from(stored)), needsUpgrade: true };
};

// ---- Tokens ---------------------------------------------------------------
// In memory, so a server restart signs everyone out. Tokens expire after TOKEN_TTL_HOURS (default 8).
const TOKEN_TTL_MS = (Number(process.env.TOKEN_TTL_HOURS) || 8) * 60 * 60 * 1000;
const tokens = new Map(); // token -> { username, expires }

const issueToken = (username) => {
  const now = Date.now();
  for (const [t, v] of tokens) if (v.expires <= now) tokens.delete(t);
  const token = crypto.randomBytes(24).toString('hex');
  tokens.set(token, { username, expires: now + TOKEN_TTL_MS });
  return token;
};

const isValidToken = (token) => {
  const entry = tokens.get(token);
  if (!entry) return false;
  if (entry.expires <= Date.now()) {
    tokens.delete(token);
    return false;
  }
  return true;
};

const revokeToken = (token) => tokens.delete(token);

// ---- Login throttling -------------------------------------------------------
// Failed attempts are counted per (IP + username) and per IP. Defaults: 5 failures per username and
// 30 per IP within 15 minutes. A correct login clears the per-username counter.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_USER = Number(process.env.LOGIN_MAX_ATTEMPTS) || 5;
const MAX_PER_IP = MAX_PER_USER * 6;
const failures = new Map(); // key -> { count, resetAt }

const bucket = (key) => {
  const now = Date.now();
  let b = failures.get(key);
  if (!b || b.resetAt <= now) {
    if (failures.size > 5000) for (const [k, v] of failures) if (v.resetAt <= now) failures.delete(k);
    b = { count: 0, resetAt: now + WINDOW_MS };
    failures.set(key, b);
  }
  return b;
};

const userKey = (ip, username) => `u|${ip}|${String(username || '').toLowerCase()}`;

// Returns the number of seconds to wait, or 0 if the attempt may go ahead.
const loginBlockedFor = (ip, username) => {
  const u = bucket(userKey(ip, username));
  const i = bucket('i|' + ip);
  const hit = u.count >= MAX_PER_USER ? u : i.count >= MAX_PER_IP ? i : null;
  return hit ? Math.ceil((hit.resetAt - Date.now()) / 1000) : 0;
};
const recordLoginFailure = (ip, username) => {
  bucket(userKey(ip, username)).count++;
  bucket('i|' + ip).count++;
};
const recordLoginSuccess = (ip, username) => failures.delete(userKey(ip, username));

module.exports = {
  hashPassword, verifyPassword, issueToken, isValidToken, revokeToken,
  loginBlockedFor, recordLoginFailure, recordLoginSuccess,
};

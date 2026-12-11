const crypto = require('crypto');

const COOKIE_NAME = 'strava_coach_session';

function getKey() {
  const secret = process.env.SESSION_SECRET || process.env.STRAVA_CLIENT_SECRET || 'fallback-dev-secret-change-me';
  return crypto.createHash('sha256').update(secret).digest();
}

function encryptSession(obj) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getKey(), iv);
  const json = JSON.stringify(obj);
  const enc = Buffer.concat([cipher.update(json, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, enc]).toString('base64url');
}

function decryptSession(token) {
  try {
    const raw = Buffer.from(token, 'base64url');
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const enc = raw.subarray(28);
    const decipher = crypto.createDecipheriv('aes-256-gcm', getKey(), iv);
    decipher.setAuthTag(tag);
    const dec = Buffer.concat([decipher.update(enc), decipher.final()]);
    return JSON.parse(dec.toString('utf8'));
  } catch {
    return null;
  }
}

function readSession(req) {
  const cookieHeader = req.headers.cookie || '';
  const match = cookieHeader
    .split(';')
    .map(c => c.trim())
    .find(c => c.startsWith(COOKIE_NAME + '='));
  if (!match) return null;
  return decryptSession(match.slice(COOKIE_NAME.length + 1));
}

function writeSessionCookie(res, sessionObj) {
  const value = encryptSession(sessionObj);
  const isProd = process.env.VERCEL === '1' || process.env.NODE_ENV === 'production';
  const attrs = [
    `${COOKIE_NAME}=${value}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=2592000',
    isProd ? 'Secure' : ''
  ].filter(Boolean);
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

async function ensureFreshToken(req, res) {
  const sess = readSession(req);
  if (!sess || !sess.refresh_token) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  if (sess.access_token && sess.expires_at && sess.expires_at > nowSec + 120) {
    return sess;
  }

  const refreshResp = await fetch('https://www.strava.com/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.STRAVA_CLIENT_ID || '',
      client_secret: process.env.STRAVA_CLIENT_SECRET || '',
      grant_type: 'refresh_token',
      refresh_token: sess.refresh_token
    })
  });

  if (!refreshResp.ok) return null;
  const refreshed = await refreshResp.json();
  const updated = {
    access_token: refreshed.access_token,
    refresh_token: refreshed.refresh_token || sess.refresh_token,
    expires_at: refreshed.expires_at,
    athlete: sess.athlete
  };
  writeSessionCookie(res, updated);
  return updated;
}

module.exports = {
  readSession,
  writeSessionCookie,
  clearSessionCookie,
  ensureFreshToken
};

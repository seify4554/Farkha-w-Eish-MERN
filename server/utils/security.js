const crypto = require("crypto");

function b64url(input) {
  return Buffer.from(input).toString("base64url");
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

function verifyPassword(password, stored) {
  try {
    const [scheme, salt, originalHash] = String(stored).split("$");
    if (scheme !== "scrypt" || !salt || !originalHash) return false;
    const candidate = crypto.scryptSync(String(password), salt, 64);
    const original = Buffer.from(originalHash, "hex");
    return candidate.length === original.length && crypto.timingSafeEqual(candidate, original);
  } catch {
    return false;
  }
}

function signToken(payload, secret, expiresSeconds = 8 * 60 * 60) {
  const header = { alg: "HS256", typ: "JWT" };
  const body = { ...payload, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + expiresSeconds };
  const encodedHeader = b64url(JSON.stringify(header));
  const encodedBody = b64url(JSON.stringify(body));
  const unsigned = `${encodedHeader}.${encodedBody}`;
  const signature = crypto.createHmac("sha256", secret).update(unsigned).digest("base64url");
  return `${unsigned}.${signature}`;
}

function verifyToken(token, secret) {
  const parts = String(token || "").split(".");
  if (parts.length !== 3) throw new Error("Invalid token");
  const [header, body, signature] = parts;
  const unsigned = `${header}.${body}`;
  const expected = crypto.createHmac("sha256", secret).update(unsigned).digest("base64url");
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) throw new Error("Invalid token");
  const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) throw new Error("Expired token");
  return payload;
}

function parseDurationSeconds(value) {
  const text = String(value || "8h").trim().toLowerCase();
  const match = text.match(/^(\d+)(s|m|h|d)$/);
  if (!match) return 8 * 60 * 60;
  const n = Number(match[1]);
  return n * ({ s: 1, m: 60, h: 3600, d: 86400 }[match[2]] || 1);
}

module.exports = { hashPassword, verifyPassword, signToken, verifyToken, parseDurationSeconds };

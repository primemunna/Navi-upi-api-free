'use strict';

const { AppError, ERROR_CODES } = require('./errors');

const store = new Map();
let lastCleanup = Date.now();

function getPositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function getClientIp(req) {
  const forwarded = req.headers && req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded.length > 0) {
    return String(forwarded[0]).split(',')[0].trim();
  }
  if (req.socket && req.socket.remoteAddress) {
    return req.socket.remoteAddress;
  }
  return 'unknown';
}

function cleanupExpired(now) {
  if (now - lastCleanup < 60000) {
    return;
  }
  lastCleanup = now;
  for (const [key, entry] of store.entries()) {
    if (entry.resetAt <= now) {
      store.delete(key);
    }
  }
}

function enforceRateLimit(req, res) {
  const maxRequests = getPositiveInt(process.env.RATE_LIMIT_MAX_REQUESTS, 60);
  const windowMs = getPositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 60000);
  const now = Date.now();

  cleanupExpired(now);

  const clientIp = getClientIp(req);
  const key = `ip:${clientIp}`;
  let entry = store.get(key);

  if (!entry || entry.resetAt <= now) {
    entry = {
      count: 0,
      resetAt: now + windowMs,
    };
  }

  entry.count += 1;
  store.set(key, entry);

  const remaining = Math.max(0, maxRequests - entry.count);
  const resetSeconds = Math.ceil((entry.resetAt - now) / 1000);

  res.setHeader('X-RateLimit-Limit', String(maxRequests));
  res.setHeader('X-RateLimit-Remaining', String(remaining));
  res.setHeader('X-RateLimit-Reset', String(Math.ceil(entry.resetAt / 1000)));

  if (entry.count > maxRequests) {
    res.setHeader('Retry-After', String(Math.max(1, resetSeconds)));
    throw new AppError(
      429,
      ERROR_CODES.RATE_LIMIT_EXCEEDED,
      `Rate limit exceeded. Try again in ${Math.max(1, resetSeconds)} seconds.`
    );
  }
}

function _resetRateLimitStore() {
  store.clear();
}

module.exports = {
  enforceRateLimit,
  getClientIp,
  _resetRateLimitStore,
};

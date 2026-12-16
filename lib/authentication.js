'use strict';

const crypto = require('crypto');
const { AppError, ERROR_CODES } = require('./errors');

function sha256Buffer(value) {
  return crypto.createHash('sha256').update(String(value), 'utf8').digest();
}

function timingSafeMatch(provided, expected) {
  const providedHash = sha256Buffer(provided);
  const expectedHash = sha256Buffer(expected);
  return crypto.timingSafeEqual(providedHash, expectedHash);
}

function authenticateRequest(req) {
  const expectedSecret = process.env.GATEWAY_API_KEY_SECRET;
  if (!expectedSecret || typeof expectedSecret !== 'string' || !expectedSecret.trim()) {
    throw new AppError(
      500,
      ERROR_CODES.SERVER_MISCONFIGURED,
      'Gateway authentication is not configured'
    );
  }

  const rawHeader = req.headers && req.headers['x-api-key'];
  const apiKey = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;

  if (!apiKey || typeof apiKey !== 'string' || !apiKey.trim()) {
    throw new AppError(
      401,
      ERROR_CODES.UNAUTHORIZED,
      'Missing X-API-Key header'
    );
  }

  if (!timingSafeMatch(apiKey.trim(), expectedSecret.trim())) {
    throw new AppError(
      403,
      ERROR_CODES.FORBIDDEN,
      'Invalid X-API-Key'
    );
  }

  return true;
}

module.exports = {
  authenticateRequest,
  timingSafeMatch,
};

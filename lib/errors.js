'use strict';

const ERROR_CODES = Object.freeze({
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  METHOD_NOT_ALLOWED: 'METHOD_NOT_ALLOWED',
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  RATE_LIMIT_EXCEEDED: 'RATE_LIMIT_EXCEEDED',
  UPSTREAM_TIMEOUT: 'UPSTREAM_TIMEOUT',
  UPSTREAM_NETWORK_ERROR: 'UPSTREAM_NETWORK_ERROR',
  UPSTREAM_INVALID_RESPONSE: 'UPSTREAM_INVALID_RESPONSE',
  UPSTREAM_ERROR: 'UPSTREAM_ERROR',
  SERVER_MISCONFIGURED: 'SERVER_MISCONFIGURED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
});

const SENSITIVE_KEYS = new Set([
  'otp',
  'token',
  'account_number',
  'accountnumber',
  'ifsc',
  'x-api-key',
  'authorization',
  'gateway_api_key_secret',
  'password',
  'secret',
]);

class AppError extends Error {
  constructor(statusCode, code, details, upstreamData = null) {
    super(typeof details === 'string' ? details : 'Request failed');
    this.name = 'AppError';
    this.statusCode = statusCode || 500;
    this.code = code || ERROR_CODES.INTERNAL_ERROR;
    this.details = details || 'Request failed';
    this.upstreamData = upstreamData;
  }
}

function redactSensitive(value) {
  if (value === null || value === undefined) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => redactSensitive(item));
  }
  if (typeof value === 'object') {
    const sanitized = {};
    for (const [key, val] of Object.entries(value)) {
      if (SENSITIVE_KEYS.has(key.toLowerCase())) {
        sanitized[key] = '[REDACTED]';
      } else {
        sanitized[key] = redactSensitive(val);
      }
    }
    return sanitized;
  }
  return value;
}

function safeLogError(context, err) {
  const safePayload = {
    context,
    code: err && err.code ? err.code : ERROR_CODES.INTERNAL_ERROR,
    statusCode: err && err.statusCode ? err.statusCode : 500,
    message: err && err.message ? err.message : 'Unexpected error',
  };
  console.error(JSON.stringify(redactSensitive(safePayload)));
}

module.exports = {
  ERROR_CODES,
  AppError,
  redactSensitive,
  safeLogError,
};

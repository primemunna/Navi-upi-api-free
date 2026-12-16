'use strict';

const { ERROR_CODES, AppError } = require('./errors');

function getAllowedOrigin(req) {
  const configured = (process.env.CORS_ALLOWED_ORIGINS || '*').trim();
  if (configured === '*') {
    return '*';
  }
  const origins = configured.split(',').map((o) => o.trim()).filter(Boolean);
  const requestOrigin = req.headers && req.headers.origin;
  if (requestOrigin && origins.includes(requestOrigin)) {
    return requestOrigin;
  }
  return origins[0] || '*';
}

function applySecurityHeaders(req, res, allowedMethods = ['GET']) {
  const methodsList = Array.from(new Set([...allowedMethods, 'OPTIONS'])).join(', ');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Access-Control-Allow-Origin', getAllowedOrigin(req));
  res.setHeader('Access-Control-Allow-Methods', methodsList);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-API-Key');
  res.setHeader('Access-Control-Max-Age', '86400');
}

function handlePreflightAndMethod(req, res, allowedMethods = ['GET']) {
  applySecurityHeaders(req, res, allowedMethods);

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return false;
  }

  if (!allowedMethods.includes(req.method)) {
    res.setHeader('Allow', [...allowedMethods, 'OPTIONS'].join(', '));
    throw new AppError(
      405,
      ERROR_CODES.METHOD_NOT_ALLOWED,
      `Method ${req.method} is not allowed. Allowed methods: ${allowedMethods.join(', ')}`
    );
  }

  return true;
}

function sendSuccess(res, { statusCode = 200, message = 'Request successful', data = {} } = {}) {
  return res.status(statusCode).json({
    success: true,
    message,
    data: data !== undefined && data !== null ? data : {},
    timestamp: new Date().toISOString(),
  });
}

function sendError(res, err) {
  const isAppError = err instanceof AppError;
  const statusCode = isAppError ? err.statusCode : 500;
  const code = isAppError ? err.code : ERROR_CODES.INTERNAL_ERROR;
  const details = isAppError
    ? err.details
    : process.env.NODE_ENV === 'production'
      ? 'An unexpected internal error occurred'
      : err && err.message
        ? err.message
        : 'An unexpected internal error occurred';

  const errorObj = {
    code,
    details,
  };

  if (isAppError && err.upstreamData && typeof err.upstreamData === 'object') {
    errorObj.upstream = err.upstreamData;
  }

  return res.status(statusCode).json({
    success: false,
    message: 'Request failed',
    error: errorObj,
    timestamp: new Date().toISOString(),
  });
}

module.exports = {
  applySecurityHeaders,
  handlePreflightAndMethod,
  sendSuccess,
  sendError,
};

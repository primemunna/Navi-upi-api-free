'use strict';

const { AppError, ERROR_CODES } = require('./errors');

function requireString(value, fieldName) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      `Missing or invalid required parameter: ${fieldName}`
    );
  }
  return value.trim();
}

function validateMobile(value) {
  const mobile = requireString(value, 'mobile').replace(/\s+/g, '');
  if (!/^[6-9]\d{9}$/.test(mobile)) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Invalid mobile parameter: expected a 10-digit Indian mobile number starting with 6-9'
    );
  }
  return mobile;
}

function validateOtp(value) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Missing or invalid required parameter: otp'
    );
  }
  const otp = value.trim();
  if (!/^\d{4,8}$/.test(otp)) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Invalid otp parameter: expected 4 to 8 digits'
    );
  }
  return otp;
}

function validateToken(value) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Missing or invalid required parameter: token'
    );
  }
  const token = value.trim();
  if (token.length < 4 || token.length > 512 || /[\r\n\0]/.test(token)) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Invalid token parameter format'
    );
  }
  return token;
}

function validateLimit(value, defaultLimit = 50, maxLimit = 500) {
  if (value === undefined || value === null || value === '') {
    return defaultLimit;
  }
  const raw = String(value).trim();
  if (!/^\d+$/.test(raw)) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      `Invalid limit parameter: expected an integer between 1 and ${maxLimit}`
    );
  }
  const parsed = Number.parseInt(raw, 10);
  if (parsed < 1 || parsed > maxLimit) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      `Invalid limit parameter: must be between 1 and ${maxLimit}`
    );
  }
  return parsed;
}

function validateUtr(value) {
  const utr = requireString(value, 'utr').toUpperCase();
  if (!/^[A-Z0-9]{10,25}$/.test(utr)) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Invalid utr parameter: expected 10 to 25 alphanumeric characters'
    );
  }
  return utr;
}

function validateAmount(value) {
  const raw = requireString(value !== undefined && value !== null ? String(value) : '', 'amount');
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Invalid amount parameter: expected a positive number with up to 2 decimal places'
    );
  }
  const numeric = Number.parseFloat(raw);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Invalid amount parameter: must be greater than 0'
    );
  }
  return numeric.toFixed(2);
}

function validateVpa(value) {
  const vpa = requireString(value, 'vpa').toLowerCase();
  if (!/^[a-z0-9._-]{2,256}@[a-z0-9.-]{2,64}$/.test(vpa) || vpa.includes('..')) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Invalid vpa parameter: expected a valid UPI ID (e.g. example@upi)'
    );
  }
  return vpa;
}

function validateIfsc(value) {
  const ifsc = requireString(value, 'ifsc').toUpperCase();
  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Invalid ifsc parameter: expected an 11-character IFSC code (e.g. SBIN0010952)'
    );
  }
  return ifsc;
}

function validateAccountNumber(value) {
  if (typeof value !== 'string' && typeof value !== 'number') {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Missing or invalid required parameter: account_number'
    );
  }
  const accountNumber = String(value).trim();
  if (!/^\d{6,18}$/.test(accountNumber)) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Invalid account_number parameter: expected 6 to 18 digits'
    );
  }
  return accountNumber;
}

async function parseJsonBody(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
      if (Array.isArray(req.body)) {
        throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Request body must be a JSON object');
      }
      return req.body;
    }
    if (typeof req.body === 'string') {
      try {
        const parsed = JSON.parse(req.body);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Request body must be a JSON object');
        }
        return parsed;
      } catch (err) {
        if (err instanceof AppError) throw err;
        throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Invalid JSON request body');
      }
    }
  }

  const chunks = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const rawBody = Buffer.concat(chunks).toString('utf8').trim();
  if (!rawBody) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Request body is required');
  }

  try {
    const parsed = JSON.parse(rawBody);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Request body must be a JSON object');
    }
    return parsed;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Invalid JSON request body');
  }
}

module.exports = {
  validateMobile,
  validateOtp,
  validateToken,
  validateLimit,
  validateUtr,
  validateAmount,
  validateVpa,
  validateIfsc,
  validateAccountNumber,
  parseJsonBody,
};

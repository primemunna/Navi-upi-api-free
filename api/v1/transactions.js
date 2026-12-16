'use strict';

const { handlePreflightAndMethod, sendSuccess, sendError } = require('../../lib/response');
const { authenticateRequest } = require('../../lib/authentication');
const { enforceRateLimit } = require('../../lib/rate-limit');
const { validateToken, validateLimit } = require('../../lib/validation');
const { forwardToUpstream } = require('../../lib/upstream');
const { safeLogError } = require('../../lib/errors');

module.exports = async function handler(req, res) {
  try {
    if (!handlePreflightAndMethod(req, res, ['GET'])) {
      return;
    }

    authenticateRequest(req);
    enforceRateLimit(req, res);

    const token = validateToken(req.query && req.query.token);
    const limit = validateLimit(req.query && req.query.limit, 50, 500);

    const result = await forwardToUpstream({
      endpoint: '/transactions.php',
      method: 'GET',
      query: { token, limit },
    });

    return sendSuccess(res, result);
  } catch (err) {
    safeLogError('transactions', err);
    return sendError(res, err);
  }
};

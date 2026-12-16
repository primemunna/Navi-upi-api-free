'use strict';

const { handlePreflightAndMethod, sendSuccess, sendError } = require('../../lib/response');
const { authenticateRequest } = require('../../lib/authentication');
const { enforceRateLimit } = require('../../lib/rate-limit');
const { validateToken, validateUtr, validateAmount } = require('../../lib/validation');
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
    const utr = validateUtr(req.query && req.query.utr);
    const amount = validateAmount(req.query && req.query.amount);

    const result = await forwardToUpstream({
      endpoint: '/validate-utr.php',
      method: 'GET',
      query: { token, utr, amount },
    });

    return sendSuccess(res, result);
  } catch (err) {
    safeLogError('validate-utr', err);
    return sendError(res, err);
  }
};

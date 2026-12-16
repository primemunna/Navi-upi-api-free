'use strict';

const { handlePreflightAndMethod, sendSuccess, sendError } = require('../../lib/response');
const { authenticateRequest } = require('../../lib/authentication');
const { enforceRateLimit } = require('../../lib/rate-limit');
const { validateToken, validateVpa } = require('../../lib/validation');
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
    const vpa = validateVpa(req.query && req.query.vpa);

    const result = await forwardToUpstream({
      endpoint: '/validate-upi.php',
      method: 'GET',
      query: { token, vpa },
    });

    return sendSuccess(res, result);
  } catch (err) {
    safeLogError('validate-upi', err);
    return sendError(res, err);
  }
};

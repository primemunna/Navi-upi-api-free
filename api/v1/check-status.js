'use strict';

const { handlePreflightAndMethod, sendSuccess, sendError } = require('../../lib/response');
const { authenticateRequest } = require('../../lib/authentication');
const { enforceRateLimit } = require('../../lib/rate-limit');
const { validateToken } = require('../../lib/validation');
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

    const result = await forwardToUpstream({
      endpoint: '/check-status.php',
      method: 'GET',
      query: { token },
    });

    return sendSuccess(res, result);
  } catch (err) {
    safeLogError('check-status', err);
    return sendError(res, err);
  }
};

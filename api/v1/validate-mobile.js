'use strict';

const { handlePreflightAndMethod, sendSuccess, sendError } = require('../../lib/response');
const { authenticateRequest } = require('../../lib/authentication');
const { enforceRateLimit } = require('../../lib/rate-limit');
const { validateToken, validateMobile } = require('../../lib/validation');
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
    const mobile = validateMobile(req.query && req.query.mobile);

    const result = await forwardToUpstream({
      endpoint: '/validate-mobile.php',
      method: 'GET',
      query: { token, mobile },
    });

    return sendSuccess(res, result);
  } catch (err) {
    safeLogError('validate-mobile', err);
    return sendError(res, err);
  }
};

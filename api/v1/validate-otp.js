'use strict';

const { handlePreflightAndMethod, sendSuccess, sendError } = require('../../lib/response');
const { authenticateRequest } = require('../../lib/authentication');
const { enforceRateLimit } = require('../../lib/rate-limit');
const { validateMobile, validateOtp, validateToken } = require('../../lib/validation');
const { forwardToUpstream } = require('../../lib/upstream');
const { safeLogError } = require('../../lib/errors');

module.exports = async function handler(req, res) {
  try {
    if (!handlePreflightAndMethod(req, res, ['GET'])) {
      return;
    }

    authenticateRequest(req);
    enforceRateLimit(req, res);

    const mobile = validateMobile(req.query && req.query.mobile);
    const otp = validateOtp(req.query && req.query.otp);
    const token = validateToken(req.query && req.query.token);

    const result = await forwardToUpstream({
      endpoint: '/validate-otp.php',
      method: 'GET',
      query: { mobile, otp, token },
    });

    return sendSuccess(res, result);
  } catch (err) {
    safeLogError('validate-otp', err);
    return sendError(res, err);
  }
};

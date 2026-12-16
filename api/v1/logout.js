'use strict';

const { handlePreflightAndMethod, sendSuccess, sendError } = require('../../lib/response');
const { authenticateRequest } = require('../../lib/authentication');
const { enforceRateLimit } = require('../../lib/rate-limit');
const { parseJsonBody, validateMobile } = require('../../lib/validation');
const { forwardToUpstream } = require('../../lib/upstream');
const { safeLogError } = require('../../lib/errors');

module.exports = async function handler(req, res) {
  try {
    if (!handlePreflightAndMethod(req, res, ['POST'])) {
      return;
    }

    authenticateRequest(req);
    enforceRateLimit(req, res);

    const body = await parseJsonBody(req);
    const mobile = validateMobile(body.mobile);

    const result = await forwardToUpstream({
      endpoint: '/logout.php',
      method: 'POST',
      body: { mobile },
    });

    return sendSuccess(res, result);
  } catch (err) {
    safeLogError('logout', err);
    return sendError(res, err);
  }
};

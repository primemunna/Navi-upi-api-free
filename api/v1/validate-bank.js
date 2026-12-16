'use strict';

const { handlePreflightAndMethod, sendSuccess, sendError } = require('../../lib/response');
const { authenticateRequest } = require('../../lib/authentication');
const { enforceRateLimit } = require('../../lib/rate-limit');
const { validateToken, validateIfsc, validateAccountNumber } = require('../../lib/validation');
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
    const ifsc = validateIfsc(req.query && req.query.ifsc);
    const accountNumber = validateAccountNumber(req.query && req.query.account_number);

    const result = await forwardToUpstream({
      endpoint: '/validate-bank.php',
      method: 'GET',
      query: {
        token,
        ifsc,
        account_number: accountNumber,
      },
    });

    return sendSuccess(res, result);
  } catch (err) {
    safeLogError('validate-bank', err);
    return sendError(res, err);
  }
};

'use strict';

const { AppError, ERROR_CODES } = require('./errors');

function getUpstreamConfig() {
  const baseUrl = (process.env.UPSTREAM_BASE_URL || 'https://demo.4qrcode.in').replace(/\/+$/, '');
  const prefixRaw = process.env.UPSTREAM_API_PREFIX || '/navi-upi';
  const prefix = prefixRaw.startsWith('/') ? prefixRaw.replace(/\/+$/, '') : `/${prefixRaw.replace(/\/+$/, '')}`;
  const timeoutParsed = Number.parseInt(process.env.UPSTREAM_TIMEOUT || '15000', 10);
  const timeoutMs = Number.isFinite(timeoutParsed) && timeoutParsed > 0 ? timeoutParsed : 15000;

  return {
    baseUrl,
    prefix,
    timeoutMs,
  };
}

function buildUpstreamUrl(endpointPath, queryParams = null) {
  const { baseUrl, prefix } = getUpstreamConfig();
  const normalizedEndpoint = endpointPath.startsWith('/') ? endpointPath : `/${endpointPath}`;
  const url = new URL(`${baseUrl}${prefix}${normalizedEndpoint}`);

  if (queryParams && typeof queryParams === 'object') {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(queryParams)) {
      if (value !== undefined && value !== null && value !== '') {
        params.set(key, String(value));
      }
    }
    const qs = params.toString();
    if (qs) {
      url.search = qs;
    }
  }

  return url.toString();
}

function isUpstreamFailurePayload(payload) {
  if (!payload || typeof payload !== 'object') {
    return false;
  }
  if (payload.success === false || payload.status === false) {
    return true;
  }
  if (typeof payload.status === 'string') {
    const normalized = payload.status.trim().toLowerCase();
    if (normalized === 'error' || normalized === 'failed' || normalized === 'fail') {
      return true;
    }
  }
  return false;
}

async function forwardToUpstream({ endpoint, method = 'GET', query = null, body = null }) {
  const { timeoutMs } = getUpstreamConfig();
  const targetUrl = buildUpstreamUrl(endpoint, query);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const fetchOptions = {
    method,
    headers: {
      Accept: 'application/json',
    },
    signal: controller.signal,
  };

  if (method !== 'GET' && method !== 'HEAD' && body !== null) {
    fetchOptions.headers['Content-Type'] = 'application/json';
    fetchOptions.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(targetUrl, fetchOptions);
  } catch (err) {
    clearTimeout(timer);
    if (err && err.name === 'AbortError') {
      throw new AppError(
        504,
        ERROR_CODES.UPSTREAM_TIMEOUT,
        `Upstream request timed out after ${timeoutMs}ms`
      );
    }
    throw new AppError(
      502,
      ERROR_CODES.UPSTREAM_NETWORK_ERROR,
      'Unable to reach upstream service'
    );
  } finally {
    clearTimeout(timer);
  }

  const rawText = await response.text();
  let parsed;
  try {
    parsed = rawText ? JSON.parse(rawText) : {};
  } catch (_parseErr) {
    throw new AppError(
      502,
      ERROR_CODES.UPSTREAM_INVALID_RESPONSE,
      'Upstream returned invalid JSON'
    );
  }

  if (!response.ok) {
    const status = response.status >= 400 && response.status < 600 ? response.status : 502;
    const message =
      (parsed && (parsed.message || parsed.error || parsed.msg)) ||
      `Upstream responded with HTTP ${response.status}`;
    throw new AppError(status, ERROR_CODES.UPSTREAM_ERROR, message, parsed);
  }

  if (isUpstreamFailurePayload(parsed)) {
    const message =
      (parsed && (parsed.message || parsed.error || parsed.msg)) ||
      'Upstream reported request failure';
    throw new AppError(400, ERROR_CODES.UPSTREAM_ERROR, message, parsed);
  }

  const successMessage =
    (parsed && typeof parsed.message === 'string' && parsed.message.trim()) ||
    'Request successful';

  return {
    statusCode: response.status,
    message: successMessage,
    data: parsed,
  };
}

module.exports = {
  getUpstreamConfig,
  buildUpstreamUrl,
  isUpstreamFailurePayload,
  forwardToUpstream,
};

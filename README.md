# Navi UPI API (v1)

A strictly API-only, URL-based REST API gateway built with **Node.js (>= 18)** and **Vercel Serverless Functions**. It validates incoming requests, enforces `X-API-Key` gateway authentication and per-IP rate limiting, and forwards authorized requests to the configured Navi UPI upstream (`https://demo.4qrcode.in/navi-upi/`).

## API Base URL

```text
https://YOUR-PROJECT.vercel.app/api/v1
```

## Authentication

Every endpoint requires the gateway API key header:

```text
X-API-Key: YOUR_GATEWAY_API_KEY
```

- `X-API-Key` authenticates your client to this Vercel gateway (`GATEWAY_API_KEY_SECRET`) using a timing-safe SHA-256 comparison.
- The gateway `X-API-Key` is completely separate from the upstream Navi session `token` passed in query parameters.
- Missing `X-API-Key` returns `401 UNAUTHORIZED`; an invalid key returns `403 FORBIDDEN`.

## Environment Variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `UPSTREAM_BASE_URL` | Yes | `https://demo.4qrcode.in` | Base URL of the authorized upstream server |
| `UPSTREAM_API_PREFIX` | Yes | `/navi-upi` | Path prefix for upstream PHP endpoints |
| `UPSTREAM_TIMEOUT` | No | `15000` | Upstream request timeout in milliseconds |
| `GATEWAY_API_KEY_SECRET` | Yes | — | Secret key expected in `X-API-Key` header |
| `NODE_ENV` | No | `production` | Runtime environment (`production` hides internal error details) |
| `RATE_LIMIT_MAX_REQUESTS` | No | `60` | Max requests per IP per window (per warm serverless instance) |
| `RATE_LIMIT_WINDOW_MS` | No | `60000` | Rate-limit window duration in milliseconds |
| `CORS_ALLOWED_ORIGINS` | No | `*` | Comma-separated allowed origins or `*` |

## Standard JSON Response Format

### Success (`2xx`)

```json
{
  "success": true,
  "message": "Request successful",
  "data": {},
  "timestamp": "2026-12-16T15:58:38.000Z"
}
```

### Error (`4xx` / `5xx`)

```json
{
  "success": false,
  "message": "Request failed",
  "error": {
    "code": "UPSTREAM_ERROR",
    "details": "Request failed"
  },
  "timestamp": "2026-12-16T15:58:38.000Z"
}
```

> **Upstream Fidelity:** Upstream payloads and HTTP status codes are preserved directly. Failed upstream responses (`success: false`, `status: false`, `status: "error"`, or non-2xx HTTP status) are never converted into successful responses. Exact upstream field names inside `data` depend on the live upstream response.

## API Endpoints

### 1. Request OTP

- **Method:** `GET`
- **URL:** `/api/v1/request-otp?mobile=NUMBER`
- **Upstream:** `GET /request-otp.php?mobile=NUMBER`
- **Parameters:** `mobile` (required, 10-digit Indian mobile starting with `6-9`)

```bash
curl -s "https://YOUR-PROJECT.vercel.app/api/v1/request-otp?mobile=9876543210" \
  -H "X-API-Key: YOUR_GATEWAY_API_KEY"
```

### 2. Validate OTP

- **Method:** `GET`
- **URL:** `/api/v1/validate-otp?mobile=NUMBER&otp=OTP&token=TOKEN`
- **Upstream:** `GET /validate-otp.php`
- **Parameters:** `mobile` (required), `otp` (required, 4–8 digits; never logged), `token` (required)

```bash
curl -s "https://YOUR-PROJECT.vercel.app/api/v1/validate-otp?mobile=9876543210&otp=123456&token=UPSTREAM_TOKEN" \
  -H "X-API-Key: YOUR_GATEWAY_API_KEY"
```

### 3. Check Status

- **Method:** `GET`
- **URL:** `/api/v1/check-status?token=TOKEN`
- **Upstream:** `GET /check-status.php?token=TOKEN`
- **Parameters:** `token` (required)

```bash
curl -s "https://YOUR-PROJECT.vercel.app/api/v1/check-status?token=UPSTREAM_TOKEN" \
  -H "X-API-Key: YOUR_GATEWAY_API_KEY"
```

### 4. Get UPI

- **Method:** `GET`
- **URL:** `/api/v1/get-upi?token=TOKEN`
- **Upstream:** `GET /get-upi.php?token=TOKEN`
- **Parameters:** `token` (required)

```bash
curl -s "https://YOUR-PROJECT.vercel.app/api/v1/get-upi?token=UPSTREAM_TOKEN" \
  -H "X-API-Key: YOUR_GATEWAY_API_KEY"
```

### 5. Transactions

- **Method:** `GET`
- **URL:** `/api/v1/transactions?token=TOKEN&limit=50`
- **Upstream:** `GET /transactions.php`
- **Parameters:** `token` (required), `limit` (optional, integer `1–500`, default `50`)

```bash
curl -s "https://YOUR-PROJECT.vercel.app/api/v1/transactions?token=UPSTREAM_TOKEN&limit=50" \
  -H "X-API-Key: YOUR_GATEWAY_API_KEY"
```

### 6. Validate UTR

- **Method:** `GET`
- **URL:** `/api/v1/validate-utr?token=TOKEN&utr=UTR&amount=1.00`
- **Upstream:** `GET /validate-utr.php`
- **Parameters:** `token` (required), `utr` (required, 10–25 alphanumeric characters), `amount` (required, positive number with up to 2 decimals)

```bash
curl -s "https://YOUR-PROJECT.vercel.app/api/v1/validate-utr?token=UPSTREAM_TOKEN&utr=123456789012&amount=1.00" \
  -H "X-API-Key: YOUR_GATEWAY_API_KEY"
```

### 7. Validate UPI

- **Method:** `GET`
- **URL:** `/api/v1/validate-upi?token=TOKEN&vpa=example@upi`
- **Upstream:** `GET /validate-upi.php`
- **Parameters:** `token` (required), `vpa` (required, valid UPI VPA format)

```bash
curl -s "https://YOUR-PROJECT.vercel.app/api/v1/validate-upi?token=UPSTREAM_TOKEN&vpa=example@upi" \
  -H "X-API-Key: YOUR_GATEWAY_API_KEY"
```

### 8. Validate Mobile

- **Method:** `GET`
- **URL:** `/api/v1/validate-mobile?token=TOKEN&mobile=NUMBER`
- **Upstream:** `GET /validate-mobile.php`
- **Parameters:** `token` (required), `mobile` (required, 10-digit Indian mobile)

```bash
curl -s "https://YOUR-PROJECT.vercel.app/api/v1/validate-mobile?token=UPSTREAM_TOKEN&mobile=9876543210" \
  -H "X-API-Key: YOUR_GATEWAY_API_KEY"
```

### 9. Validate Bank

- **Method:** `GET`
- **URL:** `/api/v1/validate-bank?token=TOKEN&ifsc=SBIN0010952&account_number=ACCOUNT`
- **Upstream:** `GET /validate-bank.php`
- **Parameters:** `token` (required), `ifsc` (required, 11-char IFSC `^[A-Z]{4}0[A-Z0-9]{6}$`), `account_number` (required, 6–18 digits; protected in logs)

```bash
curl -s "https://YOUR-PROJECT.vercel.app/api/v1/validate-bank?token=UPSTREAM_TOKEN&ifsc=SBIN0010952&account_number=12345678901" \
  -H "X-API-Key: YOUR_GATEWAY_API_KEY"
```

### 10. Logout

- **Method:** `POST`
- **URL:** `/api/v1/logout`
- **Upstream:** `POST /logout.php`
- **Headers:** `Content-Type: application/json`, `X-API-Key: YOUR_GATEWAY_API_KEY`
- **Body:** `{ "mobile": "9876543210" }`

```bash
curl -s -X POST "https://YOUR-PROJECT.vercel.app/api/v1/logout" \
  -H "Content-Type: application/json" \
  -H "X-API-Key: YOUR_GATEWAY_API_KEY" \
  -d '{"mobile":"9876543210"}'
```

## Error Codes

| Code | HTTP Status | Meaning |
| --- | --- | --- |
| `UNAUTHORIZED` | `401` | Missing `X-API-Key` header |
| `FORBIDDEN` | `403` | Invalid `X-API-Key` |
| `METHOD_NOT_ALLOWED` | `405` | Unsupported HTTP method for endpoint |
| `VALIDATION_ERROR` | `400` | Missing or invalid query/body parameter |
| `RATE_LIMIT_EXCEEDED` | `429` | Too many requests from client IP |
| `UPSTREAM_TIMEOUT` | `504` | Upstream did not respond within `UPSTREAM_TIMEOUT` |
| `UPSTREAM_NETWORK_ERROR` | `502` | Network failure reaching upstream |
| `UPSTREAM_INVALID_RESPONSE` | `502` | Upstream returned non-JSON response |
| `UPSTREAM_ERROR` | `4xx / 5xx` | Upstream returned an error status or failure payload |
| `SERVER_MISCONFIGURED` | `500` | `GATEWAY_API_KEY_SECRET` is not set |
| `INTERNAL_ERROR` | `500` | Unexpected server error |

## Vercel Deployment

1. Push the `navi-upi-api` directory to a GitHub repository.
2. Import the repository into [Vercel](https://vercel.com/new).
3. Set all environment variables from `.env.example` in **Project Settings -> Environment Variables** (including a strong `GATEWAY_API_KEY_SECRET`).
4. Deploy. Vercel automatically detects `api/v1/*.js` as Serverless Functions under `https://YOUR-PROJECT.vercel.app/api/v1/*`.

## Testing

1. **Auth check (expect `401`):**
   ```bash
   curl -i "https://YOUR-PROJECT.vercel.app/api/v1/check-status?token=test"
   ```
2. **Validation check (expect `400`):**
   ```bash
   curl -i "https://YOUR-PROJECT.vercel.app/api/v1/request-otp?mobile=123" \
     -H "X-API-Key: YOUR_GATEWAY_API_KEY"
   ```
3. **Live upstream flow:** Call `request-otp`, then `validate-otp` with the received `otp` and `token`, then `check-status`, `get-upi`, `transactions`, the validation endpoints, and `logout`.

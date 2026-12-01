# CORS Configuration & Debugging Summary

## 🔍 CORS Issues Identified & Fixed

### Problems Found:

1. **Rate Limiter Blocking OPTIONS Requests**: Rate limiters were potentially blocking CORS preflight (OPTIONS) requests
2. **Missing Explicit OPTIONS Handler**: No explicit handling for OPTIONS preflight requests
3. **Helmet CORS Conflicts**: Helmet's default CORS policies might interfere
4. **Incomplete CORS Headers**: Missing some required headers in Vercel config
5. **No Logging**: No way to debug CORS issues in production

---

## ✅ Solutions Implemented

### 1. **CORS Logging Middleware** (`src/app.ts`)

- **Location**: Applied FIRST, before all other middleware
- **Purpose**: Log all CORS-related request details
- **Logs**:
  - Request method, path, origin
  - Access-Control-Request-Method header
  - Access-Control-Request-Headers header
  - User-Agent
- **OPTIONS Handling**: Explicitly handles OPTIONS preflight requests immediately, bypassing all other middleware

### 2. **Explicit OPTIONS Handler**

```typescript
if (method === "OPTIONS") {
  // Returns immediately with proper CORS headers
  // Status 200, no body
}
```

### 3. **Rate Limiter Updates** (`src/shared/middleware/rateLimiter.middleware.ts`)

- Added `skipOptionsRequests` function
- Both `authLimiter` and `apiLimiter` now skip OPTIONS requests
- Prevents rate limiting from blocking CORS preflight

### 4. **Helmet Configuration Updates**

- Disabled CORS-related helmet policies:
  - `crossOriginEmbedderPolicy: false`
  - `crossOriginOpenerPolicy: false`
  - `crossOriginResourcePolicy: false`
- Prevents conflicts with our CORS configuration

### 5. **Enhanced CORS Configuration**

```typescript
{
  origin: "*",
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "Accept", "Origin"],
  exposedHeaders: ["Content-Range", "X-Content-Range"],
  credentials: false, // Required when origin is "*"
  maxAge: 86400, // 24 hours cache
  preflightContinue: false,
  optionsSuccessStatus: 200,
}
```

### 6. **Response Header Logging**

- Logs all CORS response headers after each request
- Helps identify if headers are being set correctly

### 7. **Vercel Configuration Updates** (`vercel.json`)

- Added `Access-Control-Max-Age` header
- Expanded `Access-Control-Allow-Headers` to include: `Accept, Origin`
- Ensures Vercel edge functions also set proper headers

---

## 📋 CORS Request Flow

### Preflight Request (OPTIONS):

```
1. Browser sends OPTIONS request
2. corsLogger middleware intercepts
3. Immediately returns 200 with CORS headers
4. No rate limiting applied
5. No other middleware runs
```

### Actual Request:

```
1. Browser sends actual request (GET/POST/etc)
2. corsLogger logs request details
3. Helmet applies security headers (CORS disabled)
4. CORS middleware adds headers
5. Rate limiter checks (skips OPTIONS)
6. Request processed
7. Response header logger logs CORS headers
8. Response sent
```

---

## 🔧 CORS Configuration Locations

### 1. **Express App** (`src/app.ts`)

- Primary CORS configuration
- Handles all HTTP requests
- Logging middleware

### 2. **Vercel Config** (`vercel.json`)

- Edge function headers
- Applied at Vercel edge level
- Backup/fallback headers

### 3. **Socket.io** (`src/socket/index.ts`)

- WebSocket CORS configuration
- Separate from HTTP CORS
- Origin: "\*"

---

## 🐛 Debugging CORS Issues

### Check Logs For:

1. **Request Origin**: Is the origin header present?
2. **OPTIONS Handling**: Are OPTIONS requests being handled?
3. **Rate Limiting**: Are requests being rate limited?
4. **Response Headers**: Are CORS headers in the response?

### Common Issues:

- **Missing Origin Header**: Some requests don't include origin (e.g., Postman, curl)
- **Rate Limiting**: Check if rate limiter is blocking requests
- **Helmet Conflicts**: Helmet might override CORS headers
- **Vercel Edge**: Vercel might cache old headers

---

## 📊 Current CORS Settings

| Setting     | Value                                                           | Notes                       |
| ----------- | --------------------------------------------------------------- | --------------------------- |
| Origin      | `*`                                                             | Allows all origins          |
| Methods     | `GET, POST, PUT, DELETE, PATCH, OPTIONS`                        | All standard methods        |
| Headers     | `Content-Type, Authorization, X-Requested-With, Accept, Origin` | Common headers              |
| Credentials | `false`                                                         | Required when origin is `*` |
| Max Age     | `86400` (24 hours)                                              | Preflight cache duration    |

---

## ⚠️ Security Notes

- **Current Config**: Allows ALL origins (`*`)
- **Credentials**: Disabled (cannot use cookies/auth headers with `*`)
- **Production**: Consider restricting origins in production
- **Rate Limiting**: Still active for non-OPTIONS requests

---

## 🚀 Next Steps

1. **Test in Production**: Deploy and check logs
2. **Monitor Logs**: Watch for CORS errors in logs
3. **Restrict Origins** (Optional): If needed, replace `*` with specific origins
4. **Enable Credentials** (If needed): Must specify origins, cannot use `*`

---

## 📝 Log Output Example

```
🌐 CORS Request Details:
   Method: OPTIONS
   Path: /api/auth/login
   Origin: https://hceub.vercel.app
   Access-Control-Request-Method: POST
   Access-Control-Request-Headers: content-type,authorization
   User-Agent: Mozilla/5.0...
   ✅ OPTIONS Preflight Request - Handling directly
```

```
🌐 CORS Request Details:
   Method: POST
   Path: /api/auth/login
   Origin: https://hceub.vercel.app
   Access-Control-Request-Method: N/A
   Access-Control-Request-Headers: N/A
   User-Agent: Mozilla/5.0...

📤 CORS Response Headers:
   Access-Control-Allow-Origin: *
   Access-Control-Allow-Methods: GET,POST,PUT,DELETE,PATCH,OPTIONS
   Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, Accept, Origin
   Status: 200
```

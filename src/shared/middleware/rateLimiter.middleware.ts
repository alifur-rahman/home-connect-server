

import rateLimit, { Options, ipKeyGenerator } from "express-rate-limit";


const keyGenerator = (req: any): string => {

  const userId = req.user?.userId;

  if (userId) {
    return `user_${userId}`;
  }

  const ip = req.ip || req.headers["x-forwarded-for"] || "unknown";
  return ipKeyGenerator(ip);
};


const skipOptionsRequests = (req: any): boolean => {
  return req.method === "OPTIONS";
};


const standardRateLimitHandler = (req: any, res: any) => {
  res.status(429).json({
    success: false,
    error: "Too many requests. Please try again later.",
    message:
      "You have exceeded the rate limit. Please wait before making more requests.",
    retryAfter: res.getHeader("Retry-After"),
  });
};



const isDevelopment = process.env.NODE_ENV === "development";
const authLimiterOptions: Partial<Options> = {
  windowMs: 15 * 60 * 1000,
  max: isDevelopment ? 50 : 5,
  message: {
    success: false,
    error: "Too many login attempts",
    message:
      "Too many login attempts from this IP. Please try again after 15 minutes.",
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator,
  handler: standardRateLimitHandler,

  skipSuccessfulRequests: false,

  skip: skipOptionsRequests,
};

export const authLimiter = rateLimit(authLimiterOptions);



const apiLimiterOptions: Partial<Options> = {
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: {
    success: false,
    error: "Rate limit exceeded",
    message:
      "You have exceeded the API rate limit. Please wait before making more requests.",
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator,
  handler: standardRateLimitHandler,

  skip: skipOptionsRequests,
};

export const apiLimiter = rateLimit(apiLimiterOptions);



const publicLimiterOptions: Partial<Options> = {
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: {
    success: false,
    error: "Rate limit exceeded",
    message: "Too many requests. Please slow down.",
  },
  standardHeaders: true,
  legacyHeaders: false,

  keyGenerator: (req: any) => {
    const ip = req.ip || req.headers["x-forwarded-for"] || "unknown";
    return ipKeyGenerator(ip);
  },
  handler: standardRateLimitHandler,
};

export const publicLimiter = rateLimit(publicLimiterOptions);



const uploadLimiterOptions: Partial<Options> = {
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: {
    success: false,
    error: "Upload limit exceeded",
    message: "Too many file uploads. Please wait before uploading more files.",
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator,
  handler: standardRateLimitHandler,
};

export const uploadLimiter = rateLimit(uploadLimiterOptions);



const sensitiveLimiterOptions: Partial<Options> = {
  windowMs: 60 * 60 * 1000,
  max: 3,
  message: {
    success: false,
    error: "Too many requests for this operation",
    message:
      "You have exceeded the limit for this sensitive operation. Please try again later.",
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator,
  handler: standardRateLimitHandler,
};

export const sensitiveLimiter = rateLimit(sensitiveLimiterOptions);



const adminReadLimiterOptions: Partial<Options> = {
  windowMs: 15 * 60 * 1000,
  max: 300,
  message: {
    success: false,
    error: "Rate limit exceeded",
    message:
      "You have exceeded the admin API rate limit. Please wait before making more requests.",
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator,
  handler: standardRateLimitHandler,
  skip: skipOptionsRequests,
};

export const adminReadLimiter = rateLimit(adminReadLimiterOptions);



const dashboardLimiterOptions: Partial<Options> = {
  windowMs: 15 * 60 * 1000,
  max: 200,
  message: {
    success: false,
    error: "Rate limit exceeded",
    message:
      "You have exceeded the dashboard API rate limit. Please wait before making more requests.",
  },
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator,
  handler: standardRateLimitHandler,
  skip: skipOptionsRequests,
};

export const dashboardLimiter = rateLimit(dashboardLimiterOptions);


export const rateLimiters = {
  auth: authLimiter,
  api: apiLimiter,
  public: publicLimiter,
  upload: uploadLimiter,
  sensitive: sensitiveLimiter,
  adminRead: adminReadLimiter,
  dashboard: dashboardLimiter,
};

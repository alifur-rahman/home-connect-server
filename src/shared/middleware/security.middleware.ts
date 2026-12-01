import cors from "cors";
import { NextFunction, Request, Response } from "express";
import helmet from "helmet";




export const corsLogger = (req: Request, res: Response, next: NextFunction) => {
  const origin = req.headers.origin;
  const method = req.method;
  const path = req.path;

  if (process.env.NODE_ENV === "development") {
    console.log("\n🌐 CORS Request Details:");
    console.log(`   Method: ${method}`);
    console.log(`   Path: ${path}`);
    console.log(`   Origin: ${origin || "No Origin Header"}`);
  }
  next();
};





const allowedOrigins = process.env.FRONTEND_URL
  ? [process.env.FRONTEND_URL, "http://localhost:3000", "http://localhost:5173"]
  : ["http://localhost:3000", "http://localhost:5173"];

const corsOptions: cors.CorsOptions = {
  origin: (requestOrigin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {

    if (!requestOrigin) return callback(null, true);


    if (process.env.NODE_ENV === "development" && requestOrigin.startsWith("http://localhost:")) {
      return callback(null, true);
    }

    if (allowedOrigins.includes("*")) {
      return callback(null, true);
    }

    if (Array.isArray(allowedOrigins) && allowedOrigins.includes(requestOrigin)) {
      return callback(null, true);
    }


    const errorMsg = `The CORS policy for this site does not allow access from the specified Origin: ${requestOrigin}`;
    return callback(new Error(errorMsg), false);
  },
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Requested-With",
    "Accept",
    "Origin",
  ],
  exposedHeaders: ["Content-Range", "X-Content-Range"],

  credentials: true,
  maxAge: 86400,
  preflightContinue: false,
  optionsSuccessStatus: 200,
};




export const responseLogger = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const originalEnd = res.end.bind(res);
  res.end = function (chunk?: any, encoding?: any, cb?: () => void) {
    if (req.method !== "OPTIONS" && process.env.NODE_ENV === "development") {
      console.log("\n📤 CORS Response Headers:");
      console.log(
        `   Access-Control-Allow-Origin: ${res.getHeader("Access-Control-Allow-Origin") || "Not Set"}`
      );
      console.log(`   Status: ${res.statusCode}`);
    }
    return originalEnd(chunk, encoding, cb);
  };
  next();
};




export const securityMiddleware = [

  corsLogger,


  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: [
          "'self'",
          "'unsafe-inline'",
          "https://cdn.jsdelivr.net",
          "https://unpkg.com",
        ],
        scriptSrc: [
          "'self'",
          "'unsafe-inline'",
          "https://cdn.jsdelivr.net",
          "https://unpkg.com",
          "blob:",
        ],
        imgSrc: ["'self'", "data:", "https:", "blob:"],
        fontSrc: ["'self'", "https://cdn.jsdelivr.net", "https://unpkg.com"],
        connectSrc: [
          "'self'",
          "*",
          "https://cdn.jsdelivr.net",
          "https://unpkg.com",
        ],
        frameSrc: ["'self'"],
        workerSrc: ["'self'", "blob:"],

        "style-src-elem": [
          "'self'",
          "'unsafe-inline'",
          "https://cdn.jsdelivr.net",
          "https://unpkg.com",
        ],
        "script-src-elem": [
          "'self'",
          "'unsafe-inline'",
          "https://cdn.jsdelivr.net",
          "https://unpkg.com",
        ],
      },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: false,
    crossOriginResourcePolicy: false,
  }),


  cors(corsOptions),


  responseLogger,
];

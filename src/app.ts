import compression from "compression";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import express from "express";
import morgan from "morgan";
import { globalRoute } from "./routes/index";
import { swaggerSpec } from "./shared/config/swagger.config";
import { ensureDBConnection } from "./shared/middleware/dbConnection.middleware";
import { errorHandler } from "./shared/middleware/errorMiddleware";
import {
  adminReadLimiter,
  apiLimiter,
  authLimiter,
  dashboardLimiter,
} from "./shared/middleware/rateLimiter.middleware";


import { securityMiddleware } from "./shared/middleware/security.middleware";
import {
  swaggerHandler,
  swaggerMiddleware,
} from "./shared/middleware/swagger.middleware";

dotenv.config();

const app = express();




app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));




app.use(securityMiddleware);





app.use("/api-docs", swaggerMiddleware);
app.get("/api-docs", swaggerHandler);


app.get("/api-docs.json", (req, res) => {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.send(swaggerSpec);
});




app.use(compression());
app.use(morgan(process.env.NODE_ENV === "development" ? "dev" : "combined"));
app.use(cookieParser());




app.get("/", (_req, res) => {
  res.json({
    message: "HomeConnect API is Running!",
    documentation: "/api-docs",
    health: "/health",
  });
});


app.get("/health", (_req, res) => {
  res.json({
    status: "OK",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
  });
});




app.use("/api", ensureDBConnection);




app.use("/api/auth", authLimiter);

app.use("/api/admin", adminReadLimiter);

app.use("/api/dashboard", dashboardLimiter);

app.use("/api", (req, res, next) => {
  
  if (req.path.startsWith("/admin")) {
    return next();
  }
  
  if (req.path.startsWith("/dashboard")) {
    return next();
  }
  return apiLimiter(req, res, next);
});




app.use("/api", globalRoute);




app.use((req, res, next) => {
  if (req.path.startsWith("/api")) {
    return res.status(404).json({
      success: false,
      message: `API route ${req.originalUrl} not found`,
    });
  }
  return res.status(404).json({
    success: false,
    message: "Route not found",
  });
});




app.use(errorHandler);

export default app;

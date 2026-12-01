import { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { connectDB } from "../config/database";
import { AppError } from "../utils/AppError";


export const ensureDBConnection = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  
  if (req.path === "/health" || req.path === "/api/health") {
    return next();
  }

  try {
    
    const readyState = mongoose.connection.readyState;

    
    if (readyState === 1) {
      
      return next();
    }

    if (readyState === 2) {
      
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error("Database connection timeout"));
        }, 10000); 

        mongoose.connection.once("connected", () => {
          clearTimeout(timeout);
          resolve(undefined);
        });

        mongoose.connection.once("error", (error) => {
          clearTimeout(timeout);
          reject(error);
        });
      });

      return next();
    }

    
    await connectDB();
    next();
  } catch (error) {
    console.error("❌ Database connection middleware error:", error);
    next(
      new AppError("Database connection failed. Please try again later.", 503),
    );
  }
};

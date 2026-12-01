import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { User } from "../../models/user/user.models";
import { ACCESS_TOKEN_COOKIE_NAME } from "../config/cookie.config";
import JWT_CONFIG from "../config/jwt.config";
import { AppError } from "../utils/AppError";

export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authHeader = req.headers.authorization;
    let token: string | undefined;

    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.substring(7);
    } else if (req.cookies && req.cookies[ACCESS_TOKEN_COOKIE_NAME]) {
      token = req.cookies[ACCESS_TOKEN_COOKIE_NAME];
    }

    if (!token) {
      throw new AppError("Access token required", 401);
    }

    const decoded = jwt.verify(token, JWT_CONFIG.access.secret) as any;

    const user = await User.findById(decoded.userId).select("-password");

    if (!user) {
      throw new AppError("User no longer exists", 401);
    }

    if (!user.isActive) {
      throw new AppError("User account is deactivated", 401);
    }

    req.user = {
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      isEmailVerified: user.isEmailVerified,
    };

    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return next(new AppError("Invalid token", 401));
    }
    if (error instanceof jwt.TokenExpiredError) {
      return next(new AppError("Token expired", 401));
    }
    next(error);
  }
};


export const requireRole = (roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }

    if (!roles.includes(req.user.role)) {
      return next(new AppError("Insufficient permissions", 403));
    }

    next();
  };
};

export const requireOwnership = (paramName: string = "id") => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new AppError("Authentication required", 401));
    }

    const resourceId = req.params[paramName];
    if (req.user.userId !== resourceId && req.user.role !== "admin") {
      return next(new AppError("You can only access your own data", 403));
    }

    next();
  };
};


export const optionalAuthMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authHeader = req.headers.authorization;
    let token: string | undefined;

    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.substring(7);
    } else if (req.cookies && req.cookies[ACCESS_TOKEN_COOKIE_NAME]) {
      token = req.cookies[ACCESS_TOKEN_COOKIE_NAME];
    }

    if (!token) {
      return next();
    }

    try {
      const decoded = jwt.verify(token, JWT_CONFIG.access.secret) as any;

      const user = await User.findById(decoded.userId).select("-password");


      if (user && user.isActive) {
        req.user = {
          userId: user._id.toString(),
          email: user.email,
          role: user.role,
          isEmailVerified: user.isEmailVerified,
        };
      }
    } catch (error) {


    }

    next();
  } catch (error) {

    next();
  }
};

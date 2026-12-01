

import { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";


export const adminOnly = (req: Request, res: Response, next: NextFunction) => {
  if (!req.user) {
    return next(new AppError("Authentication required", 401));
  }

  const userRole = req.user.role;

  
  if (userRole === "admin") {
    return next();
  }

  
  return next(
    new AppError("Only administrators can perform this action", 403),
  );
};


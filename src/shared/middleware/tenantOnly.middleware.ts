

import { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";


export const tenantOnly = (req: Request, res: Response, next: NextFunction) => {
  if (!req.user) {
    return next(new AppError("Authentication required", 401));
  }

  const userRole = req.user.role;

  
  if (userRole === "tenant") {
    return next();
  }

  
  if (userRole === "landlord") {
    return next(
      new AppError(
        "Landlords cannot perform this action. Landlords are property providers and cannot rent or book properties.",
        403,
      ),
    );
  }

  
  if (userRole === "admin" || userRole === "support") {
    return next();
  }

  
  return next(
    new AppError("You do not have permission to perform this action", 403),
  );
};


export const blockLandlord = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (!req.user) {
    return next(new AppError("Authentication required", 401));
  }

  if (req.user.role === "landlord") {
    return next(
      new AppError(
        "Landlords cannot perform this action. As a property provider, you can only list and manage your own properties.",
        403,
      ),
    );
  }

  return next();
};

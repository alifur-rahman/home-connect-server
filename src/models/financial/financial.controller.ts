

import { NextFunction, Request, Response } from "express";
import { AppError } from "../../shared/utils/AppError";
import { validateRequest } from "../../shared/middleware/validateRequest";
import { catchAsync } from "../../shared/utils/catchAsync";
import sendResponse from "../../shared/utils/sendResponse";
import {
  FinancialSummaryFiltersSchema,
  FinancialSummaryFiltersInput,
} from "./financial.validation";
import { financialService } from "./financial.service";

class FinancialController {
  
  getFinancialSummary = [
    validateRequest(FinancialSummaryFiltersSchema, "query"),
    catchAsync(
      async (
        req: Request<any, any, any, FinancialSummaryFiltersInput>,
        res: Response,
        next: NextFunction
      ) => {
        const userId = req.user?.userId;
        const userRole = req.user?.role as
          | "tenant"
          | "landlord"
          | "admin"
          | "support";

        if (!userId) {
          return next(new AppError("Authentication required", 401));
        }

        
        if (!["landlord", "admin", "support"].includes(userRole)) {
          return next(new AppError("Insufficient permissions", 403));
        }

        const filters = {
          propertyId: req.query.propertyId,
          startDate: req.query.startDate
            ? new Date(req.query.startDate as string)
            : undefined,
          endDate: req.query.endDate
            ? new Date(req.query.endDate as string)
            : undefined,
          months: req.query.months
            ? parseInt(req.query.months as string)
            : undefined,
        };

        const summary = await financialService.getFinancialSummary(
          userId,
          userRole as "landlord" | "admin" | "support",
          filters
        );

        sendResponse(
          res,
          200,
          "Financial summary retrieved successfully",
          summary
        );
      }
    ),
  ];
}

export const financialController = new FinancialController();




import { NextFunction, Request, Response } from "express";
import { AppError } from "../../shared/utils/AppError";
import { validateRequest } from "../../shared/middleware/validateRequest";
import { catchAsync } from "../../shared/utils/catchAsync";
import sendResponse from "../../shared/utils/sendResponse";
import {
  CreateMaintenanceRequestSchema,
  MaintenanceFiltersSchema,
  MaintenanceRequestIdSchema,
  UpdateMaintenanceRequestSchema,
  CreateMaintenanceRequestInput,
  MaintenanceFiltersInput,
  MaintenanceRequestIdParams,
  UpdateMaintenanceRequestInput,
} from "./maintenance.validation";
import { maintenanceService } from "./maintenance.service";

class MaintenanceController {
  
  createMaintenanceRequest = [
    validateRequest(CreateMaintenanceRequestSchema, "body"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const tenantId = req.user?.userId;
      if (!tenantId) {
        return next(new AppError("Authentication required", 401));
      }

      const request = await maintenanceService.createMaintenanceRequest(
        tenantId,
        req.body as CreateMaintenanceRequestInput
      );

      sendResponse(
        res,
        201,
        "Maintenance request created successfully",
        request
      );
    }),
  ];

  
  getMaintenanceRequests = [
    validateRequest(MaintenanceFiltersSchema, "query"),
    catchAsync(
      async (
        req: Request<any, any, any, MaintenanceFiltersInput>,
        res: Response,
        next: NextFunction
      ) => {
        const userId = req.user?.userId;
        const userRole = req.user?.role as
          | "tenant"
          | "landlord"
          | "admin"
          | "support";

        const filters = req.query as MaintenanceFiltersInput;
        const result = await maintenanceService.getMaintenanceRequests(
          filters,
          userId,
          userRole
        );

        sendResponse(
          res,
          200,
          "Maintenance requests retrieved successfully",
          result.requests,
          {
            page: result.page,
            limit: result.limit,
            total: result.total,
            totalPages: result.totalPages,
          }
        );
      }
    ),
  ];

  
  getMaintenanceRequestById = [
    validateRequest(MaintenanceRequestIdSchema, "params"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      const userRole = req.user?.role as
        | "tenant"
        | "landlord"
        | "admin"
        | "support";

      const { id } = req.params as MaintenanceRequestIdParams;
      const request = await maintenanceService.getMaintenanceRequestById(
        id,
        userId,
        userRole
      );

      sendResponse(
        res,
        200,
        "Maintenance request retrieved successfully",
        request
      );
    }),
  ];

  
  updateMaintenanceRequest = [
    validateRequest(MaintenanceRequestIdSchema, "params"),
    validateRequest(UpdateMaintenanceRequestSchema, "body"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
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

      const { id } = req.params as MaintenanceRequestIdParams;
      const updatedRequest = await maintenanceService.updateMaintenanceRequest(
        id,
        req.body as UpdateMaintenanceRequestInput,
        userId,
        userRole as "landlord" | "admin" | "support"
      );

      sendResponse(
        res,
        200,
        "Maintenance request updated successfully",
        updatedRequest
      );
    }),
  ];
}

export const maintenanceController = new MaintenanceController();


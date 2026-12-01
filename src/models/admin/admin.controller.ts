

import { NextFunction, Request, Response } from "express";
import { validateRequest } from "../../shared/middleware/validateRequest";
import { AppError } from "../../shared/utils/AppError";
import { catchAsync } from "../../shared/utils/catchAsync";
import sendResponse from "../../shared/utils/sendResponse";
import { VerificationStatusType } from "../property/property.interface";
import { adminService } from "./admin.service";
import { createStaffAccountSchema } from "./admin.validation";

class AdminController {

  getPendingProperties = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const status = req.query.status as VerificationStatusType | undefined;
      const sort = req.query.sort as string | undefined;

      const result = await adminService.getPendingProperties({
        page,
        limit,
        status,
        sort,
      });

      sendResponse(
        res,
        200,
        "Pending properties retrieved successfully",
        result.properties,
        {
          page,
          limit,
          total: result.pagination.total,
          totalPages: result.pagination.totalPages,
          hasNext: page < result.pagination.totalPages,
          hasPrev: page > 1,
        },
      );
    },
  );


  getPropertyForReview = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const { id } = req.params;
      const property = await adminService.getPropertyForReview(id);

      sendResponse(res, 200, "Property retrieved successfully", property);
    },
  );


  verifyProperty = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const { id } = req.params;
      const { verificationStatus, verificationNotes } = req.body;
      const userId = req.user?.userId;
      const userRole = req.user?.role;

      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }


      if (userRole !== "admin" && userRole !== "support") {
        return next(
          new AppError("Only admins and support staff can verify properties", 403),
        );
      }

      const property = await adminService.verifyProperty(id, userId, {
        verificationStatus,
        verificationNotes,
      });


      let message = "Property verification status updated";
      if (verificationStatus === "approved") {
        message = "Property has been approved and verified ✅";
      } else if (verificationStatus === "rejected") {
        message = "Property has been rejected ❌";
      } else if (verificationStatus === "under_review") {
        message = "Property is now under review 🔍";
      }

      sendResponse(res, 200, message, property);
    },
  );


  addDocument = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const { id } = req.params;
      const { url, type } = req.body;

      const property = await adminService.addDocument(id, { url, type });

      sendResponse(res, 201, "Document added successfully", property);
    },
  );


  removeDocument = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const { id } = req.params;
      const { url } = req.body;

      if (!url) {
        return next(new AppError("Document URL is required", 400));
      }

      const property = await adminService.removeDocument(id, url);

      sendResponse(res, 200, "Document removed successfully", property);
    },
  );


  getAdminStats = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const stats = await adminService.getAdminStats();

      sendResponse(res, 200, "Admin statistics retrieved successfully", stats);
    },
  );


  clearCache = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      // Redis removed
      // await redis.flushall();
      sendResponse(res, 200, "System cache disabled (Redis removed)", null);
    },
  );




  getAllUsers = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {

      const options = {
        page: parseInt(req.query.page as string) || 1,
        limit: Math.min(parseInt(req.query.limit as string) || 20, 100),
        search: req.query.search as string | undefined,
        role: req.query.role as
          | "tenant"
          | "landlord"
          | "admin"
          | "support"
          | undefined,
        status: (req.query.status as "active" | "blocked" | "all") || "all",
        sortBy:
          (req.query.sortBy as "createdAt" | "name" | "email" | "lastLogin") ||
          "createdAt",
        sortOrder: (req.query.sortOrder as "asc" | "desc") || "desc",
      };

      const result = await adminService.getAllUsers(options);

      sendResponse(
        res,
        200,
        "Users retrieved successfully",
        result.users,
        result.pagination,
      );
    },
  );


  getUserById = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const { id } = req.params;
      const user = await adminService.getUserById(id);

      sendResponse(res, 200, "User retrieved successfully", user);
    },
  );


  updateUserStatus = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const { id } = req.params;
      const { isActive, reason } = req.body;
      const adminId = req.user?.userId;
      const requesterRole = req.user?.role;

      if (!adminId) {
        return next(new AppError("Admin authentication required", 401));
      }


      if (typeof isActive !== "boolean") {
        return next(
          new AppError(
            "isActive status is required and must be a boolean",
            400,
          ),
        );
      }

      const result = await adminService.updateUserStatus(id, adminId, requesterRole, {
        isActive,
        reason,
      });


      const statusMessage =
        result.action === "activated"
          ? `User ${result.user?.name} has been activated successfully ✅`
          : `User ${result.user?.name} has been blocked 🚫`;

      sendResponse(res, 200, statusMessage, result.user);
    },
  );


  deleteUser = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const { id } = req.params;
      const { reason } = req.body;
      const adminId = req.user?.userId;
      const requesterRole = req.user?.role;

      if (!adminId) {
        return next(new AppError("Admin authentication required", 401));
      }

      const result = await adminService.deleteUser(id, adminId, requesterRole, reason);

      sendResponse(res, 200, result.message, {
        userId: result.userId,
        deletedAt: result.deletedAt,
      });
    },
  );


  restoreUser = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const { id } = req.params;
      const result = await adminService.restoreUser(id);

      sendResponse(res, 200, result.message, result.user);
    },
  );


  getUserStats = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const stats = await adminService.getUserStats();

      sendResponse(res, 200, "User statistics retrieved successfully", stats);
    },
  );


  createStaffAccount = [
    validateRequest(createStaffAccountSchema.shape.body, "body"),
    catchAsync(
      async (req: Request, res: Response, next: NextFunction) => {
        const adminId = req.user?.userId;

        if (!adminId) {
          return next(new AppError("Admin authentication required", 401));
        }

        const { name, email, password, role, phone } = req.body;
        const requesterRole = req.user?.role;

        const result = await adminService.createStaffAccount(
          {
            name,
            email,
            password,
            role: (role as "Admin") || "support",
            phoneNumber: phone,
          },
          adminId,
          requesterRole,
        );

        sendResponse(res, 201, result.message, result.user);
      },
    ),
  ];
}

export const adminController = new AdminController();

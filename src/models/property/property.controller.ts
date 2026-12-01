import { NextFunction, Request, Response } from "express";
import { validateRequest } from "../../shared/middleware/validateRequest";

import { AppError } from "../../shared/utils/AppError";
import { catchAsync } from "../../shared/utils/catchAsync";
import sendResponse from "../../shared/utils/sendResponse";
import { ICreatePropertyRequest } from "./property.interface";
import { propertyService } from "./property.service";
import {
  CreatePropertySchema,
  PropertyIdSchema,
  PropertyIdentifierSchema,
  PropertyStatusSchema,
  UpdatePropertySchema,
  type UpdatePropertyInput,
} from "./property.validation";

export class PropertyController {
  createProperty = [
    validateRequest(CreatePropertySchema, "body"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
      const imageFiles = files?.["images"] || [];
      const documentFiles = files?.["documents"] || [];


      if (!imageFiles || imageFiles.length === 0) {
        return next(
          new AppError(
            "At least one image is required to create a property.",
            400,
          ),
        );
      }


      if (imageFiles.length > 10) {
        return next(
          new AppError(
            "Maximum 10 images allowed. Please reduce the number of images.",
            400,
          ),
        );
      }

      const property = await propertyService.createProperty(
        req.user!.userId,
        req.body as unknown as ICreatePropertyRequest,
        imageFiles,
        documentFiles,
      );

      sendResponse(res, 201, "Property created successfully", property, {
        page: 1,
        limit: 1,
        total: 1,
        totalPages: 1,
        hasNext: false,
        hasPrev: false,
      });
    }),
  ];


  getProperties = [
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {

      const userRole = req.user?.role;
      // Cache removed


      const result = await propertyService.getProperties(req.query, userRole);


      const responseData = {
        properties: result.properties,
        meta: {
          total: result.total,
          page: result.page,
          totalPages: result.totalPages,
          hasNext: result.hasNext,
          hasPrev: result.hasPrev,
        }
      };
      // Cache set removed


      sendResponse(
        res,
        200,
        "Properties fetched successfully",
        result.properties,
        {
          total: result.total,
          page: result.page,
          totalPages: result.totalPages,
          hasNext: result.hasNext,
          hasPrev: result.hasPrev,
        },
      );
    }),
  ];

  getProperty = [
    validateRequest(PropertyIdentifierSchema, "params"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      // Cache removed


      const property = await propertyService.getPropertyById(req.params.id);

      if (!property) {
        return next(new AppError("Property not found", 404));
      }



      sendResponse(res, 200, "Property fetched successfully", property, {
        page: 1,
        limit: 1,
        total: 1,
        totalPages: 1,
        hasNext: false,
        hasPrev: false,
      });
    }),
  ];

  updateProperty = [
    validateRequest(PropertyIdSchema, "params"),
    validateRequest(UpdatePropertySchema, "body"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const property = await propertyService.updateProperty(
        req.params.id,
        req.user!.userId,
        req.body as UpdatePropertyInput,
      );






      sendResponse(res, 200, "Property updated successfully", property, {
        page: 1,
        limit: 1,
        total: 1,
        totalPages: 1,
        hasNext: false,
        hasPrev: false,
      });
    }),
  ];

  deleteProperty = [
    validateRequest(PropertyIdSchema, "params"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const { reason } = req.body;
      await propertyService.deleteProperty(
        req.params.id,
        req.user!.userId,
        req.user!.role,
        reason,
      );




      sendResponse(res, 200, "Property deleted successfully", null);
    }),
  ];


  getFeaturedProperties = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 6;
      const properties = await propertyService.getFeaturedProperties(limit);

      sendResponse(
        res,
        200,
        "Featured properties fetched successfully",
        properties,
        {
          page: 1,
          limit: properties.length,
          total: properties.length,
          totalPages: 1,
          hasNext: false,
          hasPrev: false,
        },
      );
    },
  );

  getPropertiesByCity = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const properties = await propertyService.getPropertiesByCity(
        req.params.city,
      );
      sendResponse(
        res,
        200,
        `Properties in ${req.params.city} fetched successfully`,
        properties,
        {
          page: 1,
          limit: properties.length,
          total: properties.length,
          totalPages: 1,
          hasNext: false,
          hasPrev: false,
        },
      );
    },
  );

  getUserProperties = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const result = await propertyService.getUserProperties(
        req.user!.userId,
        req.query,
      );

      sendResponse(
        res,
        200,
        "User properties fetched successfully",
        result.properties,
        {
          total: result.total,
          page: result.page,
          totalPages: result.totalPages,
          hasNext: result.hasNext,
          hasPrev: result.hasPrev,
        },
      );
    },
  );

  getAvailableFilters = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const filters = await propertyService.getAvailableFilters();
      sendResponse(res, 200, "Filters fetched successfully", filters, {
        page: 1,
        limit: 1,
        total: 1,
        totalPages: 1,
        hasNext: false,
        hasPrev: false,
      });
    },
  );

  getCityStats = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const cities = req.query.cities as string | undefined;
      const citiesList = cities ? cities.split(",") : [];
      const stats = await propertyService.getCityStats(citiesList);
      sendResponse(res, 200, "City stats fetched successfully", stats);
    },
  );

  getUserFavoriteProperties = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const listingType = req.query.listingType as "rent" | "sale" | undefined;

      const result = await propertyService.getUserFavoriteProperties(
        req.user!.userId,
        page,
        limit,
        listingType,
      );

      sendResponse(
        res,
        200,
        "Favorite properties fetched successfully",
        result.properties,
        {
          total: result.total,
          page: result.page,
          totalPages: result.totalPages,
          hasNext: result.hasNext,
          hasPrev: result.hasPrev,
        },
      );
    },
  );


  updatePropertyStatus = [
    validateRequest(PropertyIdSchema, "params"),
    validateRequest(PropertyStatusSchema, "body"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const { id } = req.params;
      const { status } = req.body;
      const userId = req.user!.userId;
      const userRole = req.user!.role;


      const allowedStatuses = ["Available", "Rented", "Sold"];
      if (!allowedStatuses.includes(status)) {
        return next(
          new AppError(
            `Invalid status. Allowed values: ${allowedStatuses.join(", ")}`,
            400,
          ),
        );
      }

      const property = await propertyService.updatePropertyStatus(
        id,
        userId,
        userRole,
        status as "Available" | "Rented" | "Sold",
      );


      let message = "Property status updated successfully";
      if (status === "Rented") {
        message = "Property marked as rented 🏠";
      } else if (status === "Sold") {
        message = "Property marked as sold 🎉";
      } else if (status === "Available") {
        message = "Property is now available for listing ✅";
      }

      sendResponse(res, 200, message, property);
    }),
  ];

  toggleFavorite = [
    validateRequest(PropertyIdSchema, "params"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const user = req.user!;
      if (user.role === 'landlord' || user.role === 'admin' || user.role === 'support') {
        const { AppError } = await import('../../shared/utils/AppError');
        throw new AppError('Only tenants can save properties to favorites', 403);
      }

      const result = await propertyService.toggleFavorite(
        req.params.id,
        req.user!.userId,
      );
      const message = result.favorited
        ? "Property saved to favorites"
        : "Property removed from favorites";
      sendResponse(res, 200, message, result);
    }),
  ];

  compareProperties = [
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const { ids } = req.query;
      let propertyIds = ids;
      if (typeof ids === 'string') {
        propertyIds = [ids];
      }

      if (!propertyIds || !Array.isArray(propertyIds)) {
        return next(
          new AppError("Please provide an array of property IDs", 400),
        );
      }

      const properties = await propertyService.getPropertiesByIds(
        propertyIds as string[],
      );
      sendResponse(
        res,
        200,
        "Comparison data fetched successfully",
        properties,
      );
    }),
  ];
}

export const propertyController = new PropertyController();

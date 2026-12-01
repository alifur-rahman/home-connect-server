
import { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";

export const parseFormData = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  
  if (
    (req.files && (req.files as Express.Multer.File[]).length > 0) ||
    Object.keys(req.body).length > 0
  ) {
    try {
      const parsedBody: any = { ...req.body };

      
      const numericFields = [
        "latitude",
        "longitude",
        "bedrooms",
        "bathrooms",
        "areaSize",
        "pricePerMonth",
        "totalPrice",
        "securityDeposit",
        "utilityDeposit",
        "maintenanceFee",
        "minimumStay",
        "maximumStay",
        "leaseDuration",
        "yearBuilt",
        "floor",
        "totalFloors",
        "lotSize",
        "taxAmount",
        "taxYear",
        "hoaFee",
        "originalPrice",
      ];

      
      const booleanFields = [
        "isFurnished",
        "priceNegotiable",
        "mortgageAvailable",
        "isAvailable",
        "featured",
      ];

      
      const arrayFields = [
        "amenities",
        "tags",
        "utilitiesIncluded",
        "videos",
        "floorPlans",
        "openHouseDates",
      ];

      
      numericFields.forEach((field) => {
        if (
          parsedBody[field] !== undefined &&
          parsedBody[field] !== null &&
          parsedBody[field] !== ""
        ) {
          const numValue = Number(parsedBody[field]);
          parsedBody[field] = isNaN(numValue) ? 0 : numValue;
        }
      });

      
      booleanFields.forEach((field) => {
        if (parsedBody[field] !== undefined && parsedBody[field] !== null) {
          if (typeof parsedBody[field] === "string") {
            parsedBody[field] =
              parsedBody[field] === "true" || parsedBody[field] === "1";
          } else {
            parsedBody[field] = Boolean(parsedBody[field]);
          }
        }
      });

      
      arrayFields.forEach((field) => {
        if (parsedBody[field] !== undefined && parsedBody[field] !== null) {
          if (typeof parsedBody[field] === "string") {
            try {
              
              parsedBody[field] = JSON.parse(parsedBody[field]);
            } catch {
              
              parsedBody[field] = parsedBody[field]
                .split(",")
                .map((item: string) => item.trim())
                .filter((item: string) => item !== "");
            }
          }
          
          if (!Array.isArray(parsedBody[field])) {
            parsedBody[field] = [];
          }
        }
      });

      
      if (parsedBody.images !== undefined) {
        delete parsedBody.images;
      }

      
      

      
      if (parsedBody.availableFrom) {
        
        if (parsedBody.availableFrom instanceof Date) {
          parsedBody.availableFrom = parsedBody.availableFrom.toISOString();
        } else if (typeof parsedBody.availableFrom === "string") {
          
          const availableFromDate = new Date(parsedBody.availableFrom);
          const now = new Date();

          
          if (availableFromDate <= now) {
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            tomorrow.setHours(0, 0, 0, 0);
            parsedBody.availableFrom = tomorrow.toISOString();
          } else {
            
            parsedBody.availableFrom = availableFromDate.toISOString();
          }
        }
      } else {
        
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(0, 0, 0, 0);
        parsedBody.availableFrom = tomorrow.toISOString();
      }

      
      if (parsedBody.offerDeadline) {
        if (parsedBody.offerDeadline instanceof Date) {
          parsedBody.offerDeadline = parsedBody.offerDeadline.toISOString();
        } else if (typeof parsedBody.offerDeadline === "string") {
          const offerDeadlineDate = new Date(parsedBody.offerDeadline);
          parsedBody.offerDeadline = offerDeadlineDate.toISOString();
        }
      }

      
      if (
        parsedBody.openHouseDates &&
        Array.isArray(parsedBody.openHouseDates)
      ) {
        parsedBody.openHouseDates = parsedBody.openHouseDates.map(
          (date: any) => {
            if (date instanceof Date) {
              return date.toISOString();
            } else if (typeof date === "string") {
              const dateObj = new Date(date);
              return dateObj.toISOString();
            }
            return date;
          },
        );
      }

      
      if (parsedBody.availableFrom instanceof Date) {
        parsedBody.availableFrom = parsedBody.availableFrom.toISOString();
      }

      
      req.body = parsedBody;

      console.log(
        "🔍 Parsed body after middleware:",
        JSON.stringify(parsedBody, null, 2),
      );
      console.log("🔍 availableFrom type:", typeof parsedBody.availableFrom);
      console.log("🔍 availableFrom value:", parsedBody.availableFrom);
    } catch (error) {
      console.error("Error parsing form data:", error);
      return next(
        new AppError(
          "Error parsing form data: " + (error as Error).message,
          400,
        ),
      );
    }
  }

  next();
};

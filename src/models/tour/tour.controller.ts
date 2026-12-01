import { NextFunction, Request, Response } from "express";
import { catchAsync } from "../../shared/utils/catchAsync";
import sendResponse from "../../shared/utils/sendResponse";
import { tourService } from "./tour.service";

export class TourController {
  scheduleTour = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      console.log("[TourController] scheduleTour called");

      const user = req.user!;
      if (user.role === 'landlord' || user.role === 'admin' || user.role === 'support') {
        const { AppError } = await import('../../shared/utils/AppError');
        throw new AppError('Only tenants can schedule visits', 403);
      }

      console.log("[TourController] req.params:", req.params);
      console.log("[TourController] req.body:", req.body);

      
      const tourData = {
        ...req.body,
        propertyId: req.params.id,
      };

      console.log("[TourController] tourData being passed to service:", tourData);

      const tour = await tourService.scheduleTour(req.user!.userId, tourData);
      sendResponse(res, 201, "Tour scheduled successfully", tour);
    },
  );

  getMyTours = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const tours = await tourService.getMyTours(req.user!.userId);
      sendResponse(res, 200, "Tours fetched successfully", tours);
    },
  );

  getPropertyTours = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const tours = await tourService.getPropertyTours(
        req.params.propertyId,
        req.user!.userId,
      );
      sendResponse(res, 200, "Property tours fetched successfully", tours);
    },
  );

  getLandlordTours = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const tours = await tourService.getLandlordTours(req.user!.userId);
      sendResponse(res, 200, "Incoming tours fetched successfully", tours);
    },
  );

  updateTourStatus = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const { status, landlordNotes, cancellationReason, cancellationBy, feedback } = req.body;
      const tour = await tourService.updateTourStatus(
        req.params.id,
        req.user!.userId,
        status,
        { landlordNotes, cancellationReason, cancellationBy, feedback }
      );
      sendResponse(res, 200, `Tour status updated to ${status}`, tour);
    },
  );

  tenantCancelTour = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const { cancellationReason, feedback } = req.body;
      const tour = await tourService.tenantCancelTour(
        req.params.id,
        req.user!.userId,
        { cancellationReason, feedback }
      );
      sendResponse(res, 200, "Tour cancelled successfully", tour);
    },
  );
  updateTour = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      const tour = await tourService.updateTour(
        req.params.id,
        req.user!.userId,
        req.body,
      );
      sendResponse(res, 200, "Tour request updated successfully", tour);
    },
  );

  deleteTour = catchAsync(
    async (req: Request, res: Response, next: NextFunction) => {
      await tourService.deleteTour(req.params.id, req.user!.userId);
      sendResponse(res, 200, "Tour request cancelled successfully", null);
    },
  );
}

export const tourController = new TourController();

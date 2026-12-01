import mongoose from "mongoose";
import { AppError } from "../../shared/utils/AppError";
import { InteractionNotificationService } from "../notification/interactionNotification.service";
import { Property } from "../property/property.model";
import { ICreateTourRequest, ITour } from "./tour.interface";
import { Tour } from "./tour.model";

export class TourService {
  public async scheduleTour(
    userId: string,
    tourData: ICreateTourRequest,
  ): Promise<ITour> {
    const { propertyId, preferredDate, notes } = tourData;

    let property;
    if (mongoose.isValidObjectId(propertyId)) {
      property = await Property.findById(propertyId);
    }

    if (!property) {
      property = await Property.findOne({ slug: propertyId });
    }

    if (!property) {
      throw new AppError("Property not found", 404);
    }

    if (property.listingType !== "rent") {
      throw new AppError(
        "Tours ('Schedule a Visit') are only available for rent properties. For sale properties, please request info (inquiry).",
        400,
      );
    }

    const existingTour = await Tour.findOne({
      user: userId,
      property: propertyId,
      status: { $in: ["pending", "approved"] },
    });

    if (existingTour) {
      throw new AppError(
        "You already have a scheduled visit for this property. You can edit or cancel your existing request.",
        400,
      );
    }

    const tour = await Tour.create({
      user: userId,
      property: propertyId,
      landlord: property.ownerId,
      preferredDate: new Date(preferredDate),
      notes,
    });

    // Notify Landlord (Optional)
    try {
      await InteractionNotificationService.notifyLandlordOfRequest({
        tenantId: userId,
        landlordId: property.ownerId.toString(),
        propertyId: propertyId,
        type: 'tour',
        details: {
          preferredDate: new Date(preferredDate).toLocaleString(),
          notes
        }
      });
    } catch (notifError) {
      console.error("Tour request notification failed:", notifError);
    }

    return tour;
  }

  public async getMyTours(userId: string): Promise<ITour[]> {
    return Tour.find({ user: userId })
      .populate("property", "title images city neighborhood")
      .populate("landlord", "name email avatar")
      .sort({ preferredDate: 1 });
  }

  public async getPropertyTours(
    propertyId: string,
    landlordId: string,
  ): Promise<ITour[]> {
    return Tour.find({ property: propertyId, landlord: landlordId })
      .populate("user", "name email avatar")
      .sort({ preferredDate: 1 });
  }

  public async getLandlordTours(landlordId: string): Promise<ITour[]> {
    return Tour.find({ landlord: landlordId })
      .populate("user", "name email avatar")
      .populate("property", "title images city neighborhood")
      .sort({ preferredDate: 1 });
  }

  public async updateTourStatus(
    tourId: string,
    landlordId: string,
    status: "approved" | "rejected" | "completed" | "cancelled",
    data?: {
      landlordNotes?: string;
      cancellationReason?: string;
      cancellationBy?: 'tenant' | 'landlord';
      feedback?: string;
    }
  ): Promise<ITour> {





    const tour = await Tour.findOne({ _id: tourId, landlord: landlordId });
    if (!tour) {
      throw new AppError("Tour request not found or unauthorized", 404);
    }

    tour.status = status;
    if (data?.landlordNotes) tour.landlordNotes = data.landlordNotes;
    if (data?.cancellationReason) tour.cancellationReason = data.cancellationReason;
    if (data?.cancellationBy) tour.cancellationBy = data.cancellationBy;
    if (data?.feedback) tour.feedback = data.feedback;

    await tour.save();

    // Notify Tenant if approved (Optional)
    if (status === 'approved') {
      try {
        await InteractionNotificationService.notifyTenantOfAction({
          tenantId: tour.user.toString(),
          landlordId: landlordId,
          propertyId: tour.property.toString(),
          type: 'tour_confirmed',
          details: {
            date: tour.preferredDate.toLocaleString()
          }
        });
      } catch (notifError) {
        console.error("Tour confirmation notification failed:", notifError);
      }
    }

    return tour;
  }
  public async cancelPendingToursForProperty(propertyId: string): Promise<void> {
    const result = await Tour.updateMany(
      {
        property: propertyId,
        status: "pending",
      },
      {
        $set: {
          status: "rejected",
          notes: "Automatically cancelled because the property was rented by another user.",
        },
      }
    );
  }


  public async updateTour(
    tourId: string,
    userId: string,
    updates: { preferredDate?: string; notes?: string },
  ): Promise<ITour> {
    const tour = await Tour.findOne({ _id: tourId, user: userId });

    if (!tour) {
      throw new AppError("Tour request not found", 404);
    }

    if (tour.status !== "pending") {
      throw new AppError("You can only edit pending tour requests", 400);
    }

    if (updates.preferredDate) {
      tour.preferredDate = new Date(updates.preferredDate);
    }
    if (updates.notes !== undefined) {
      tour.notes = updates.notes;
    }

    await tour.save();




    return tour;
  }

  public async deleteTour(tourId: string, userId: string): Promise<void> {


    const result = await Tour.findOneAndDelete({
      _id: tourId,
      user: userId,
    });

    if (!result) {
      throw new AppError("Tour request not found", 404);
    }





  }

  public async tenantCancelTour(
    tourId: string,
    userId: string,
    data: {
      cancellationReason?: string;
      feedback?: string;
    }
  ): Promise<ITour> {
    const tour = await Tour.findOne({ _id: tourId, user: userId });
    if (!tour) {
      throw new AppError("Tour request not found or unauthorized", 404);
    }


    if (['completed', 'rejected', 'cancelled'].includes(tour.status)) {
      throw new AppError(`Cannot cancel tour that is already ${tour.status} `, 400);
    }

    tour.status = 'cancelled';
    tour.cancellationBy = 'tenant';
    if (data.cancellationReason) tour.cancellationReason = data.cancellationReason;
    if (data.feedback) tour.feedback = data.feedback;

    await tour.save();
    return tour;
  }
}

export const tourService = new TourService();

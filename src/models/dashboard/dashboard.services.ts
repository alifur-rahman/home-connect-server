

import { Types } from "mongoose";
import { AppError } from "../../shared/utils/AppError";
import { Booking } from "../booking/booking.model";
import { Message } from "../chat/chat.model";
import { MaintenanceRequest } from "../maintenance/maintenance.model";
import { Notification } from "../notification/notification.model";
import { Payment } from "../payment/payment.model";
import Property from "../property/property.model";
import { User } from "../user/user.models";
import {
  IActivity,
  IActivityResponse,
  IDashboardOverviewResponse,
  IDashboardStats,
  IMaintenanceFilters,
  IMaintenanceRequest,
  IMaintenanceRequestResponse,
  TActivityAction,
} from "./dashboard.interface";
import { Activity } from "./dashboard.model";
import {
  ActivityFiltersInput,
  CreateMaintenanceRequestInput,
  UpdateMaintenanceRequestInput,
} from "./dashboard.validation";

export type TUserRole = "tenant" | "landlord" | "admin" | "support";

export class DashboardService {



  async getDashboardOverview(
    userId: string,
    userRole: TUserRole,
  ): Promise<IDashboardOverviewResponse> {
    if (userRole === "admin") {
      return this.getAdminDashboardOverview();
    } else if (userRole === "landlord") {
      return this.getLandlordDashboardOverview(userId);
    } else if (userRole === "tenant") {
      return this.getTenantDashboardOverview(userId);
    } else {
      return this.getSupportDashboardOverview();
    }
  }

  private async calculateRevenue(userId?: string, userRole?: TUserRole): Promise<number> {
    try {
      const query: any = {
        status: { $in: ["paid", "processing"] },
      };

      if (userRole === "landlord" && userId) {

        query.landlord = new Types.ObjectId(userId);
      } else if (userRole === "tenant" && userId) {

        return 0;
      }


      const result = await Payment.aggregate([
        { $match: query },
        {
          $group: {
            _id: null,
            total: { $sum: "$amount" },
          },
        },
      ]);

      return result.length > 0 ? result[0].total : 0;
    } catch (error) {
      console.error("Error calculating revenue:", error);
      return 0;
    }
  }

  private async getAdminDashboardOverview(): Promise<IDashboardOverviewResponse> {
    const [
      totalProperties,
      totalPropertiesForRent,
      totalPropertiesForSale,
      occupiedProperties,
      totalUsers,
      totalLandlords,
      pendingMaintenanceCount,
      totalRevenue,
      recentActivity,
      pendingMaintenanceRequests,
    ] = await Promise.all([
      Property.countDocuments(),
      Property.countDocuments({ listingType: "rent" }),
      Property.countDocuments({ listingType: "sale" }),
      Property.countDocuments({ status: "rented" }),
      User.countDocuments(),
      User.countDocuments({ role: "landlord" }),
      MaintenanceRequest.countDocuments({ status: "reported" }),
      this.calculateRevenue(),
      this.getActivities({ page: 1, limit: 10 }),
      this.getMaintenanceRequests({ status: "reported", page: 1, limit: 5 }),
    ]);

    const stats: IDashboardStats = {
      totalProperties,
      totalPropertiesForRent,
      totalPropertiesForSale,
      occupiedProperties,
      totalUsers,
      totalLandlords: totalLandlords,
      pendingMaintenance: pendingMaintenanceCount,
      totalRevenue,
    };

    return {
      stats,
      recentActivity: recentActivity.activities,
      pendingMaintenanceRequests: pendingMaintenanceRequests.requests,
    };
  }

  private async getLandlordDashboardOverview(
    userId: string,
  ): Promise<IDashboardOverviewResponse> {
    const landlordId = new Types.ObjectId(userId);


    const landlordPropertyIds = await Property.find({ owner: landlordId }).distinct("_id");

    const [
      totalProperties,
      totalPropertiesForRent,
      totalPropertiesForSale,
      occupiedProperties,
      pendingMaintenanceCount,
      totalRevenue,
      recentActivity,
      totalBookings,
      pendingBookings,
      activeTenants,
    ] = await Promise.all([
      Property.countDocuments({ owner: landlordId }),
      Property.countDocuments({ owner: landlordId, listingType: "rent" }),
      Property.countDocuments({ owner: landlordId, listingType: "sale" }),
      Property.countDocuments({ owner: landlordId, status: "rented" }),
      MaintenanceRequest.countDocuments({
        propertyId: { $in: landlordPropertyIds },
        status: "reported",
      }),
      this.calculateRevenue(userId, "landlord"),
      this.getActivities({ userId: userId, page: 1, limit: 10 }),
      Booking.countDocuments({ landlord: landlordId }),
      Booking.countDocuments({ landlord: landlordId, status: "pending" }),
      Booking.distinct("tenant", { landlord: landlordId, status: { $in: ["confirmed", "completed"] } }),
    ]);


    const pendingMaintenanceRequests = await this.getMaintenanceRequests(
      {
        status: "reported",
        page: 1,
        limit: 5,
      },
      userId,
      "landlord",
    );

    const stats: IDashboardStats = {
      totalProperties,
      totalPropertiesForRent,
      totalPropertiesForSale,
      occupiedProperties,
      totalUsers: activeTenants.length,
      totalLandlords: 0,
      pendingMaintenance: pendingMaintenanceCount,
      totalRevenue,
    };


    return {
      stats: {
        ...stats,

        totalBookings: totalBookings,
        pendingBookings: pendingBookings,
        activeTenants: activeTenants.length,
      },
      recentActivity: recentActivity.activities,
      pendingMaintenanceRequests: pendingMaintenanceRequests.requests,
    };
  }

  private async getTenantDashboardOverview(
    userId: string,
  ): Promise<IDashboardOverviewResponse> {
    const tenantId = new Types.ObjectId(userId);

    const [
      myMaintenanceRequests,
      myActivity,
      totalBookings,
      pendingBookings,
      confirmedBookings,
    ] = await Promise.all([
      this.getMaintenanceRequests({ tenantId: userId, page: 1, limit: 5 }),
      this.getActivities({ userId: userId, page: 1, limit: 10 }),
      Booking.countDocuments({ tenant: tenantId }),
      Booking.countDocuments({ tenant: tenantId, status: "pending" }),
      Booking.countDocuments({ tenant: tenantId, status: { $in: ["confirmed", "completed"] } }),
    ]);

    const stats: IDashboardStats = {
      totalProperties: 0,
      totalPropertiesForRent: 0,
      totalPropertiesForSale: 0,
      occupiedProperties: 0,
      totalUsers: 0,
      totalLandlords: 0,
      pendingMaintenance: myMaintenanceRequests.total,
      totalRevenue: 0,

      totalBookings,
      pendingBookings,
      activeTenants: confirmedBookings,
    };

    return {
      stats,
      recentActivity: myActivity.activities,
      pendingMaintenanceRequests: myMaintenanceRequests.requests,
    };
  }

  private async getSupportDashboardOverview(): Promise<IDashboardOverviewResponse> {
    const [pendingMaintenanceCount, pendingMaintenanceRequests] =
      await Promise.all([
        MaintenanceRequest.countDocuments({ status: "reported" }),
        this.getMaintenanceRequests({ status: "reported", page: 1, limit: 10 }),
      ]);

    const stats: IDashboardStats = {
      totalProperties: 0,
      totalPropertiesForRent: 0,
      totalPropertiesForSale: 0,
      occupiedProperties: 0,
      totalUsers: 0,
      totalLandlords: 0,
      pendingMaintenance: pendingMaintenanceCount,
      totalRevenue: 0,
    };

    return {
      stats,
      recentActivity: [],
      pendingMaintenanceRequests: pendingMaintenanceRequests.requests,
    };
  }





  async createActivity(
    user: Types.ObjectId,
    action: TActivityAction,
    entityId: Types.ObjectId,
    entityModel: "Property" | "User" | "MaintenanceRequest" | "Payment",
    message: string,
  ): Promise<IActivity> {
    const activity = await Activity.create({
      user,
      action,
      entityId,
      entityModel,
      message,
    });
    return activity;
  }

  async getActivities(filters: ActivityFiltersInput): Promise<{
    activities: IActivityResponse[];
    total: number;
    totalPages: number;
  }> {
    const {
      page = 1,
      limit = 20,
      action,
      userId,
      entityId,
      entityModel,
    } = filters;
    const query: any = {};

    if (action) query.action = action;
    if (userId) query.user = new Types.ObjectId(userId);
    if (entityId) query.entityId = new Types.ObjectId(entityId);
    if (entityModel) query.entityModel = entityModel;

    const skip = (page - 1) * limit;

    const [activities, total] = await Promise.all([
      Activity.find(query)
        .populate("user", "name avatar")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Activity.countDocuments(query),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      activities: activities.map(this.transformActivity),
      total,
      totalPages,
    };
  }

  async markActivityAsRead(activityId: string, userId: string): Promise<IActivityResponse> {
    const activity = await Activity.findById(activityId);
    if (!activity) {
      throw new AppError("Activity not found", 404);
    }


    if (!activity.read) {
      activity.read = true;
      activity.readBy = new Types.ObjectId(userId);
      activity.readAt = new Date();
      await activity.save();
    }


    await activity.populate("user", "name avatar");

    return this.transformActivity(activity.toObject());
  }

  async markAllActivitiesAsRead(userId: string): Promise<{ count: number }> {
    const result = await Activity.updateMany(
      {
        user: new Types.ObjectId(userId),
        read: false,
      },
      {
        $set: {
          read: true,
          readBy: new Types.ObjectId(userId),
          readAt: new Date(),
        },
      }
    );

    return { count: result.modifiedCount };
  }





  async createMaintenanceRequest(
    tenantId: string,
    data: CreateMaintenanceRequestInput,
  ): Promise<IMaintenanceRequest> {
    const { property: propertyId, title, description, priority } = data;

    const property = await Property.findById(propertyId);
    if (!property) {
      throw new AppError("Property not found", 404);
    }

    const request = await MaintenanceRequest.create({
      propertyId: new Types.ObjectId(propertyId),
      tenantId: new Types.ObjectId(tenantId),
      landlordId: property.owner,
      title,
      description,
      priority,
      category: (data as any).category || "other",
      status: "reported",
    });

    await createActivityLog(
      new Types.ObjectId(tenantId),
      "maintenance_requested",
      request._id,
      "MaintenanceRequest",
      `New maintenance request: "${title}"`,
    );

    return request;
  }

  async getMaintenanceRequests(
    filters: IMaintenanceFilters,
    userId?: string,
    userRole?: TUserRole,
  ): Promise<{
    requests: IMaintenanceRequestResponse[];
    total: number;
    totalPages: number;
  }> {
    const {
      page = 1,
      limit = 10,
      status,
      priority,
      propertyId,
      tenantId,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = filters;
    const query: any = {};

    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (propertyId) query.property = new Types.ObjectId(propertyId);
    if (tenantId) query.tenant = new Types.ObjectId(tenantId);


    if (userRole === "landlord" && userId && !propertyId) {

      const landlordPropertyIds = await Property.find({
        owner: new Types.ObjectId(userId),
      }).distinct("_id");
      query.propertyId = { $in: landlordPropertyIds };
    } else if (userRole === "tenant" && userId && !tenantId) {

      query.tenantId = new Types.ObjectId(userId);
    }

    const skip = (page - 1) * limit;
    const sort: any = { [sortBy]: sortOrder === "desc" ? -1 : 1 };


    const [requests, total] = await Promise.all([
      MaintenanceRequest.find(query)
        .populate("propertyId", "title address owner")
        .populate("tenantId", "name email avatar")
        .populate("landlordId", "name email")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      MaintenanceRequest.countDocuments(query),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      requests: requests.map(this.transformMaintenanceRequest),
      total,
      totalPages,
    };
  }

  async updateMaintenanceRequest(
    requestId: string,
    data: UpdateMaintenanceRequestInput,
    userId: string,
    userRole: TUserRole,
  ): Promise<IMaintenanceRequest | null> {
    const request = await MaintenanceRequest.findById(requestId);
    if (!request) {
      throw new AppError("Maintenance request not found", 404);
    }

    if (userRole !== "admin") {
      const property = await Property.findById(request.property);
      if (property?.ownerId.toString() !== userId) {
        throw new AppError(
          "You are not authorized to update this request",
          403,
        );
      }
    }

    const oldStatus = request.status;
    const { status, priority } = data;
    if (status) request.status = status;
    if (priority) request.priority = priority;

    await request.save();

    if (status && status !== oldStatus) {
      await createActivityLog(
        new Types.ObjectId(userId),
        "maintenance_status_changed",
        request._id,
        "MaintenanceRequest",
        `Maintenance status changed to ${status}`,
      );
    }

    return request;
  }




  private transformActivity(activity: any): IActivityResponse {
    return {
      id: activity._id.toString(),
      user: {
        id: activity.user?._id?.toString() || activity.user.toString(),
        name: activity.user?.name || "System",
        avatar: activity.user?.avatar,
      },
      action: activity.action,
      message: activity.message,
      entityId: activity.entityId.toString(),
      entityModel: activity.entityModel,
      read: activity.read || false,
      readAt: activity.readAt?.toISOString(),
      createdAt: activity.createdAt.toISOString(),
    };
  }

  private transformMaintenanceRequest(
    request: any,
  ): IMaintenanceRequestResponse {
    const landlord = request.landlordId || { _id: "" };

    return {
      id: request._id.toString(),
      propertyId: request.propertyId?._id?.toString() || request.propertyId?.toString() || "",
      property: {
        id: request.propertyId?._id?.toString() || request.propertyId?.toString() || "",
        title: request.propertyId?.title || "Unknown Property",
        address: request.propertyId?.address || "N/A",
      },
      tenantId: request.tenantId?._id?.toString() || request.tenantId?.toString() || "",
      tenant: {
        id: request.tenantId?._id?.toString() || request.tenantId?.toString() || "",
        name: request.tenantId?.name || "Unknown Tenant",
        email: request.tenantId?.email || "",
        avatar: request.tenantId?.avatar,
      },
      landlordId: landlord._id?.toString() || landlord.toString() || "",
      landlord: {
        id: landlord._id?.toString() || landlord.toString() || "",
        name: landlord.name || "Unknown Landlord",
        email: landlord.email || "",
      },
      category: request.category || "other",
      title: request.title,
      description: request.description,
      status: request.status,
      priority: request.priority,
      images: request.images,
      estimatedCost: request.estimatedCost,
      completionDate: request.completionDate?.toISOString(),
      createdAt: request.createdAt?.toISOString(),
      updatedAt: request.updatedAt?.toISOString() || new Date().toISOString(),
    };
  }





  async getDashboardCounts(
    userId: string,
    userRole: TUserRole,
  ): Promise<{
    unreadMessages: number;
    unreadNotifications: number;
    pendingMaintenance: number;
  }> {
    const userIdObj = new Types.ObjectId(userId);


    const unreadMessages = await Message.countDocuments({
      receiver: userIdObj,
      isRead: false,
    });


    const unreadNotifications = await Notification.countDocuments({
      userId: userIdObj,
      isRead: false,
    });


    let pendingMaintenance = 0;
    if (userRole === "landlord") {
      const landlordPropertyIds = await Property.find({
        owner: userIdObj,
      }).distinct("_id");
      pendingMaintenance = await MaintenanceRequest.countDocuments({
        propertyId: { $in: landlordPropertyIds },
        status: "reported",
      });
    } else if (userRole === "tenant") {
      pendingMaintenance = await MaintenanceRequest.countDocuments({
        tenantId: userIdObj,
        status: "reported",
      });
    } else if (userRole === "admin" || userRole === "support") {
      pendingMaintenance = await MaintenanceRequest.countDocuments({
        status: "reported",
      });
    }

    return {
      unreadMessages,
      unreadNotifications,
      pendingMaintenance,
    };
  }
}

export const dashboardService = new DashboardService();

export const createActivityLog = async (
  user: Types.ObjectId,
  action: TActivityAction,
  entityId: Types.ObjectId,
  entityModel: "Property" | "User" | "MaintenanceRequest" | "Payment",
  message: string,
) => {
  try {
    await Activity.create({
      user,
      action,
      entityId,
      entityModel,
      message,
    });
  } catch (error) {
    console.error("Failed to create activity log:", error);
  }
};

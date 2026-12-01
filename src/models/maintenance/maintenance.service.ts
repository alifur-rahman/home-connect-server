

import { Types } from "mongoose";
import { AppError } from "../../shared/utils/AppError";
import { Property } from "../property/property.model";
import { User } from "../user/user.models";

import {
  ICreateMaintenanceRequest,
  IMaintenanceFilters,
  IMaintenanceRequest,
  IMaintenanceRequestResponse,
  IUpdateMaintenanceRequest,
} from "./maintenance.interface";
import { MaintenanceRequest } from "./maintenance.model";

class MaintenanceService {
  
  async createMaintenanceRequest(
    tenantId: string,
    data: ICreateMaintenanceRequest
  ): Promise<IMaintenanceRequest> {
    const { propertyId, title, description, category, priority, images } = data;

    
    const property = await Property.findById(propertyId);
    if (!property) {
      throw new AppError("Property not found", 404);
    }

    
    const landlordId = property.owner.toString();

    
    const tenant = await User.findById(tenantId);
    if (!tenant) {
      throw new AppError("Tenant not found", 404);
    }

    
    const landlord = await User.findById(landlordId);
    if (!landlord) {
      throw new AppError("Landlord not found", 404);
    }

    
    const request = await MaintenanceRequest.create({
      propertyId: new Types.ObjectId(propertyId),
      tenantId: new Types.ObjectId(tenantId),
      landlordId: new Types.ObjectId(landlordId),
      title,
      description,
      category,
      priority: priority || "medium",
      status: "reported",
      images: images || [],
    });

    
    const { sendNotificationToUser } = await import("../../socket");

    
    await sendNotificationToUser(landlordId, {
      type: "maintenance",
      title: "New Maintenance Request",
      message: `New ${priority} priority maintenance request: ${title}`,
      data: {
        requestId: request._id,
        propertyId,
        tenantId
      }
    });

    return request;
  }

  
  async getMaintenanceRequests(
    filters: IMaintenanceFilters,
    userId?: string,
    userRole?: "tenant" | "landlord" | "admin" | "support"
  ): Promise<{
    requests: IMaintenanceRequestResponse[];
    total: number;
    totalPages: number;
    page: number;
    limit: number;
  }> {
    const {
      page = 1,
      limit = 10,
      status,
      priority,
      category,
      propertyId,
      tenantId,
      landlordId,
      sortBy = "createdAt",
      sortOrder = "desc",
    } = filters;

    const query: Record<string, unknown> = {};

    
    if (status) query.status = status;
    if (priority) query.priority = priority;
    if (category) query.category = category;
    if (propertyId) query.propertyId = new Types.ObjectId(propertyId);
    if (tenantId) query.tenantId = new Types.ObjectId(tenantId);
    if (landlordId) query.landlordId = new Types.ObjectId(landlordId);

    
    if (userRole === "tenant" && userId && !tenantId) {
      
      query.tenantId = new Types.ObjectId(userId);
    } else if (userRole === "landlord" && userId && !landlordId) {
      
      const landlordProperties = await Property.find({
        owner: new Types.ObjectId(userId),
      }).distinct("_id");
      query.propertyId = { $in: landlordProperties };
    }
    

    const skip = (page - 1) * limit;
    const sort: Record<string, 1 | -1> = {
      [sortBy]: sortOrder === "desc" ? -1 : 1,
    };

    const [requests, total] = await Promise.all([
      MaintenanceRequest.find(query)
        .populate("propertyId", "title address")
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
      requests: requests.map((req) => this.transformMaintenanceRequest(req)),
      total,
      totalPages,
      page,
      limit,
    };
  }

  
  async getMaintenanceRequestById(
    requestId: string,
    userId?: string,
    userRole?: "tenant" | "landlord" | "admin" | "support"
  ): Promise<IMaintenanceRequestResponse> {
    const request = await MaintenanceRequest.findById(requestId)
      .populate("propertyId", "title address")
      .populate("tenantId", "name email avatar")
      .populate("landlordId", "name email")
      
      .lean();

    if (!request) {
      throw new AppError("Maintenance request not found", 404);
    }

    
    
    const tenantId = (request as any).tenantId?._id?.toString() || (request as any).tenantId?.toString();
    const landlordId = (request as any).landlordId?._id?.toString() || (request as any).landlordId?.toString();

    if (userRole === "tenant" && userId) {
      if (tenantId !== userId) {
        throw new AppError(
          "You are not authorized to view this maintenance request",
          403
        );
      }
    } else if (userRole === "landlord" && userId) {
      if (landlordId !== userId) {
        throw new AppError(
          "You are not authorized to view this maintenance request",
          403
        );
      }
    }
    

    return this.transformMaintenanceRequest(request);
  }

  
  async updateMaintenanceRequest(
    requestId: string,
    data: IUpdateMaintenanceRequest,
    userId: string,
    userRole: "landlord" | "admin" | "support"
  ): Promise<IMaintenanceRequestResponse> {
    const request = await MaintenanceRequest.findById(requestId);

    if (!request) {
      throw new AppError("Maintenance request not found", 404);
    }

    
    if (userRole === "landlord") {
      if (request.landlordId.toString() !== userId) {
        throw new AppError(
          "You are not authorized to update this maintenance request",
          403
        );
      }
    }

    const previousStatus = request.status;
    

    
    if (data.status !== undefined) {
      request.status = data.status;
    }
    if (data.estimatedCost !== undefined) {
      request.estimatedCost = data.estimatedCost;
    }
    if (data.completionDate !== undefined) {
      request.completionDate = data.completionDate;
    }

    
    await request.save();

    
    const { sendNotificationToUser } = await import("../../socket");

    
    if (previousStatus !== request.status) {
      await sendNotificationToUser(request.tenantId.toString(), {
        type: "maintenance",
        title: "Maintenance Status Updated",
        message: `Your maintenance request "${request.title}" status is now: ${request.status}`,
        data: {
          requestId: request._id,
          propertyId: request.propertyId,
          status: request.status
        }
      });
    }

    
    
    
    
    
    
    
    

    
    const updatedRequest = await MaintenanceRequest.findById(requestId)
      .populate("propertyId", "title address")
      .populate("tenantId", "name email avatar")
      .populate("landlordId", "name email")
      
      .lean();

    return this.transformMaintenanceRequest(updatedRequest!);
  }

  
  private transformMaintenanceRequest(
    request: any
  ): IMaintenanceRequestResponse {
    return {
      id: request._id.toString(),
      propertyId: request.propertyId._id
        ? request.propertyId._id.toString()
        : request.propertyId.toString(),
      property: {
        id: request.propertyId._id
          ? request.propertyId._id.toString()
          : request.propertyId.toString(),
        title: request.propertyId.title || "Unknown Property",
        address: request.propertyId.address || "Unknown Address",
      },
      tenantId: request.tenantId._id
        ? request.tenantId._id.toString()
        : request.tenantId.toString(),
      tenant: {
        id: request.tenantId._id
          ? request.tenantId._id.toString()
          : request.tenantId.toString(),
        name: request.tenantId.name || "Unknown Tenant",
        email: request.tenantId.email || "",
        avatar: request.tenantId.avatar,
      },
      landlordId: request.landlordId._id
        ? request.landlordId._id.toString()
        : request.landlordId.toString(),
      landlord: {
        id: request.landlordId._id
          ? request.landlordId._id.toString()
          : request.landlordId.toString(),
        name: request.landlordId.name || "Unknown Landlord",
        email: request.landlordId.email || "",
      },
      title: request.title,
      description: request.description,
      category: request.category,
      priority: request.priority,
      status: request.status,
      images: request.images || [],
      estimatedCost: request.estimatedCost,
      completionDate: request.completionDate
        ? request.completionDate.toISOString()
        : undefined,
      assignedVendorId: request.assignedVendorId
        ? request.assignedVendorId._id
          ? request.assignedVendorId._id.toString()
          : request.assignedVendorId.toString()
        : undefined,
      assignedVendor: request.assignedVendorId && request.assignedVendorId._id
        ? {
          id: request.assignedVendorId._id.toString(),
          name: request.assignedVendorId.name || "Unknown Vendor",
          serviceCategory: request.assignedVendorId.serviceCategory,
          contactPerson: request.assignedVendorId.contactPerson || "",
          phoneNumber: request.assignedVendorId.phoneNumber || "",
          email: request.assignedVendorId.email || "",
          rating: request.assignedVendorId.rating || 0,
          isVerified: request.assignedVendorId.isVerified || false,
        }
        : undefined,
      createdAt: request.createdAt.toISOString(),
      updatedAt: request.updatedAt.toISOString(),
    };
  }
}

export const maintenanceService = new MaintenanceService();


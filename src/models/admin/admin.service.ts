

import { FilterQuery, Types } from "mongoose";
import { AppError } from "../../shared/utils/AppError";
import {
  IProperty,
  IVerificationDocument,
  VerificationStatusType,
} from "../property/property.interface";
import { Property } from "../property/property.model";
import { IUser, UserRole } from "../user/user.interface";
import { User } from "../user/user.models";

interface VerifyPropertyData {
  verificationStatus: VerificationStatusType;
  verificationNotes?: string;
}

interface PaginationOptions {
  page: number;
  limit: number;
  status?: VerificationStatusType;
  sort?: string;
}



interface GetUsersOptions {
  page: number;
  limit: number;
  search?: string;
  role?: UserRole;
  status?: "active" | "blocked" | "all";
  sortBy?: "createdAt" | "name" | "email" | "lastLogin";
  sortOrder?: "asc" | "desc";
}

interface UpdateUserStatusData {
  isActive: boolean;
  reason?: string;
}

interface UserStats {
  totalUsers: number;
  activeUsers: number;
  blockedUsers: number;
  deletedUsers: number;
  byRole: {
    tenant: number;
    landlord: number;
    admin: number;
  };
}

class AdminService {

  async getPendingProperties(options: PaginationOptions) {

    const { page, limit, status, sort } = options;
    const skip = (page - 1) * limit;


    const filter: FilterQuery<IProperty> = {
      isDeleted: { $ne: true },
    };
    if (status) {
      filter.verificationStatus = status;
    }


    const [properties, total] = await Promise.all([
      Property.find(filter)
        .select(
          "title ownerId verificationStatus documents createdAt address city images slug",
        )
        .populate("ownerId", "name email phoneNumber avatar")
        .sort({ createdAt: sort === 'asc' ? 1 : -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Property.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / limit);


    const transformedProperties = properties.map((property: any) => ({
      id: property._id.toString(),
      slug: property.slug,
      title: property.title,
      address: property.address || "",
      city: property.city || "",
      owner: {
        id: property.ownerId?._id?.toString() || property.ownerId?.toString() || "",
        name: property.ownerId?.name || "Unknown",
        email: property.ownerId?.email || "",
        phoneNumber: property.ownerId?.phoneNumber,
        avatar: property.ownerId?.avatar,
      },
      verificationStatus: property.verificationStatus,
      documents: property.documents || [],
      createdAt: property.createdAt?.toISOString() || new Date().toISOString(),
      images: property.images || [],
    }));

    return {
      properties: transformedProperties,
      pagination: {
        total,
        page,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }


  async getPropertyForReview(identifier: string) {

    const isObjectId = Types.ObjectId.isValid(identifier);
    const query: FilterQuery<IProperty> = isObjectId ? { _id: identifier } : { slug: identifier };

    const property = await Property.findOne(query)
      .populate("ownerId", "name email phoneNumber avatar createdAt")
      .populate("verifiedBy", "name email")
      .lean();

    if (!property) {
      throw new AppError("Property not found", 404);
    }


    const transformedProperty: any = {
      ...property,
      id: property._id.toString(),

      owner: property.ownerId
        ? {
          id: (property.ownerId as any)._id?.toString() || (property.ownerId as any).toString(),
          name: (property.ownerId as any).name || "Unknown",
          email: (property.ownerId as any).email || "",
          phoneNumber: (property.ownerId as any).phoneNumber,
          avatar: (property.ownerId as any).avatar,
        }
        : null,
      verifiedBy: property.verifiedBy
        ? {
          id: (property.verifiedBy as any)._id?.toString() || (property.verifiedBy as any).toString(),
          name: (property.verifiedBy as any).name || "Unknown",
          email: (property.verifiedBy as any).email || "",
        }
        : undefined,
      verificationDate: property.verificationDate?.toISOString(),
      createdAt: property.createdAt?.toISOString() || new Date().toISOString(),
    };


    delete transformedProperty._id;
    delete transformedProperty.__v;

    return transformedProperty;
  }


  async verifyProperty(
    propertyId: string,
    adminId: string,
    data: VerifyPropertyData,
  ) {
    const property = await Property.findById(propertyId);

    if (!property) {
      throw new AppError("Property not found", 404);
    }


    property.verificationStatus = data.verificationStatus;
    property.verificationNotes = data.verificationNotes;
    property.verificationDate = new Date();
    property.verifiedBy = new Types.ObjectId(adminId);


    if (data.verificationStatus === "approved") {
      property.isVerified = true;
    } else if (data.verificationStatus === "rejected") {
      property.isVerified = false;
    }

    await property.save();


    const updatedProperty = await Property.findById(propertyId)
      .populate("ownerId", "name email phoneNumber avatar")
      .populate("verifiedBy", "name email")
      .lean();

    return updatedProperty;
  }


  async addDocument(
    propertyId: string,
    document: Omit<IVerificationDocument, "uploadedAt">,
  ) {
    const property = await Property.findById(propertyId);

    if (!property) {
      throw new AppError("Property not found", 404);
    }


    const newDocument: IVerificationDocument = {
      ...document,
      uploadedAt: new Date(),
    };

    property.documents.push(newDocument);


    if (property.verificationStatus === "pending") {
      property.verificationStatus = "under_review";
    }

    await property.save();

    return property;
  }


  async removeDocument(propertyId: string, documentUrl: string) {
    const property = await Property.findById(propertyId);

    if (!property) {
      throw new AppError("Property not found", 404);
    }

    const documentIndex = property.documents.findIndex(
      (doc) => doc.url === documentUrl,
    );

    if (documentIndex === -1) {
      throw new AppError("Document not found", 404);
    }

    property.documents.splice(documentIndex, 1);
    await property.save();

    return property;
  }


  async getAdminStats() {
    const [
      totalProperties,
      pendingVerification,
      underReview,
      approved,
      rejected,
      totalAvailable,
      totalRented,
      totalSold,
    ] = await Promise.all([
      Property.countDocuments(),
      Property.countDocuments({ verificationStatus: "pending" }),
      Property.countDocuments({ verificationStatus: "under_review" }),
      Property.countDocuments({ verificationStatus: "approved" }),
      Property.countDocuments({ verificationStatus: "rejected" }),
      Property.countDocuments({ status: "Available" }),
      Property.countDocuments({ status: "Rented" }),
      Property.countDocuments({ status: "Sold" }),
    ]);


    const userStats = await this.getUserStats();

    return {
      totalProperties,
      verification: {
        pending: pendingVerification,
        underReview,
        approved,
        rejected,
      },
      propertyStatus: {
        available: totalAvailable,
        rented: totalRented,
        sold: totalSold,
      },
      users: userStats,
    };
  }




  async getUserStats(): Promise<UserStats> {
    const [totalUsers, activeUsers, blockedUsers, deletedUsers] = await Promise.all([
      User.countDocuments({ isDeleted: { $ne: true } }),
      User.countDocuments({ isDeleted: { $ne: true }, isActive: true }),
      User.countDocuments({ isDeleted: { $ne: true }, isActive: false }),
      User.countDocuments({ isDeleted: true }),
    ]);

    const [tenantCount, landlordCount, adminCount] = await Promise.all([
      User.countDocuments({ role: "tenant", isDeleted: { $ne: true } }),
      User.countDocuments({ role: "landlord", isDeleted: { $ne: true } }),
      User.countDocuments({ role: "admin", isDeleted: { $ne: true } })
    ]);

    return {
      totalUsers,
      activeUsers,
      blockedUsers,
      deletedUsers,
      byRole: {
        tenant: tenantCount,
        landlord: landlordCount,
        admin: adminCount
      }
    };
  }


  async getAllUsers(options: GetUsersOptions) {
    const {
      page,
      limit,
      search,
      role,
      status = "all",
      sortBy = "createdAt",
      sortOrder = "desc",
    } = options;
    const skip = (page - 1) * limit;



    const filter: FilterQuery<IUser> = {

      isDeleted: { $ne: true },
    };


    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }


    if (role) {
      filter.role = role;
    }


    if (status === "active") {
      filter.isActive = true;
    } else if (status === "blocked") {
      filter.isActive = false;
    }



    const sortOptions: Record<string, 1 | -1> = {
      [sortBy]: sortOrder === "asc" ? 1 : -1,
    };


    const [users, total] = await Promise.all([
      User.find(filter)
        .select(
          "-password -refreshToken -emailVerificationToken -passwordResetToken",
        )
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    const totalPages = Math.ceil(total / limit);


    const transformedUsers = users.map((user: any) => ({
      ...user,
      id: user._id.toString(),
      _id: undefined,
    }));

    return {
      users: transformedUsers,
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }


  async getUserById(identifier: string) {

    const isObjectId = Types.ObjectId.isValid(identifier);
    const query: FilterQuery<IUser> = isObjectId ? { _id: identifier } : { slug: identifier };

    const user = await User.findOne(query)
      .select(
        "-password -refreshToken -emailVerificationToken -passwordResetToken",
      )
      .lean();

    if (!user) {
      throw new AppError("User not found", 404);
    }


    if (user.isDeleted) {
      throw new AppError("User has been deleted", 410);
    }

    return {
      ...user,
      id: (user as any)._id.toString(),
      _id: undefined,
    };
  }


  async updateUserStatus(
    userId: string,
    adminId: string,
    requesterRole: string | undefined,
    data: UpdateUserStatusData,
  ) {
    const user = await User.findById(userId);

    if (!user) {
      throw new AppError("User not found", 404);
    }


    if (userId === adminId) {
      throw new AppError("You cannot change your own account status", 400);
    }


    if (user.isDeleted) {
      throw new AppError(
        "Cannot update status of a deleted user. Consider restoring the user first.",
        400,
      );
    }


    if (requesterRole !== "admin") {
      if (user.role === "admin") {
        throw new AppError(
          "Only Admins can manage other Admin accounts.",
          403,
        );
      }
    }


    if (user.role === "admin" && !data.isActive) {
      if (requesterRole !== "admin") {
        throw new AppError(
          "Admin accounts can only be blocked by other admins.",
          403,
        );
      }
    }


    user.isActive = data.isActive;
    await user.save();


    const updatedUser = await User.findById(userId)
      .select(
        "-password -refreshToken -emailVerificationToken -passwordResetToken",
      )
      .lean();

    return {
      user: updatedUser,
      action: data.isActive ? "activated" : "blocked",
      reason: data.reason,
    };
  }


  async deleteUser(userId: string, adminId: string, requesterRole: string | undefined, reason?: string) {
    const user = await User.findById(userId);

    if (!user) {
      throw new AppError("User not found", 404);
    }


    if (userId === adminId) {
      throw new AppError(
        "You cannot delete your own account. Contact another administrator.",
        400,
      );
    }


    if (user.isDeleted) {
      throw new AppError("User is already deleted", 400);
    }


    if (user.role === "admin") {
      if (requesterRole !== "admin") {
        throw new AppError(
          "Admin accounts can only be deleted by other admins.",
          403,
        );
      }
    }


    user.isDeleted = true;
    user.deletedAt = new Date();
    user.isActive = false;


    user.refreshToken = undefined;
    user.passwordResetToken = undefined;
    user.emailVerificationToken = undefined;

    await user.save();

    return {
      message: "User has been deleted successfully",
      userId: user._id,
      deletedAt: user.deletedAt,
      reason,
    };
  }


  async restoreUser(userId: string) {
    const user = await User.findById(userId);

    if (!user) {
      throw new AppError("User not found", 404);
    }

    if (!user.isDeleted) {
      throw new AppError("User is not deleted", 400);
    }

    user.isDeleted = false;
    user.deletedAt = undefined;
    user.isActive = true;

    await user.save();

    const restoredUser = await User.findById(userId)
      .select(
        "-password -refreshToken -emailVerificationToken -passwordResetToken",
      )
      .lean();

    return {
      message: "User has been restored successfully",
      user: restoredUser,
    };
  }


  async createStaffAccount(
    staffData: {
      name: string;
      email: string;
      password: string;
      role: "Admin";
      phoneNumber?: string;
    },
    createdBy: string,
    requesterRole?: string,
  ) {

    if (requesterRole !== "Admin") {
      throw new AppError(
        "Only Admins can create staff accounts.",
        403,
      );
    }

    const existingUser = await User.findOne({ email: staffData.email.toLowerCase() });
    if (existingUser) {
      throw new AppError("User already exists with this email", 409);
    }


    let normalizedPhone = staffData.phoneNumber;
    if (staffData.phoneNumber) {

      const cleanedPhone = staffData.phoneNumber.replace(/[\s\-()]/g, '');





      const phoneRegex = /^(\+?[1-9]\d{1,14}|0\d{9,10})$/;

      if (!phoneRegex.test(cleanedPhone)) {
        throw new AppError("Invalid phone number format. Use format: +8801712345678 or 01712345678", 400);
      }


      if (cleanedPhone.startsWith('0') && cleanedPhone.length >= 10) {
        normalizedPhone = '+880' + cleanedPhone.substring(1);
      } else if (!cleanedPhone.startsWith('+')) {

        normalizedPhone = '+' + cleanedPhone;
      } else {
        normalizedPhone = cleanedPhone;
      }
    }



    const staffUser = await User.create({
      name: staffData.name,
      email: staffData.email.toLowerCase(),
      password: staffData.password,
      role: staffData.role,
      phoneNumber: normalizedPhone,
      isActive: true,
      isEmailVerified: true,
      isPhoneVerified: true, // Auto-verify phone for staff 
    });


    const createdUser = await User.findById(staffUser._id)
      .select(
        "-password -refreshToken -emailVerificationToken -passwordResetToken",
      )
      .lean();

    return {
      message: `${staffData.role === "Admin" ? "Admin" : "Staff"} account created successfully`,
      user: {
        ...createdUser,
        id: createdUser!._id.toString(),
        _id: undefined,
      },
    };
  }
}

export const adminService = new AdminService();

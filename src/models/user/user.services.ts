
import { Types } from "mongoose";
import { ParsedQs } from "qs";
import { AppError } from "../../shared/utils/AppError";
import { QueryFeatures } from "../../shared/utils/queryFeatures";
import { Property } from "../property/property.model";
import { IUser, IUserCreate, IUserUpdate } from "./user.interface";
import { User } from "./user.models";

export class UserService {
  public async createUser(userData: IUserCreate): Promise<IUser> {
    const existingUser = await User.findOne({ email: userData.email });
    if (existingUser) {
      throw new AppError("User already exists with this email", 400);
    }

    const user = new User(userData);
    await user.save();
    user.password = "";

    return user;
  }

  public async getUserById(identifier: string): Promise<IUser | null> {
    const isObjectId = Types.ObjectId.isValid(identifier);
    const query = isObjectId
      ? { _id: identifier }
      : {
        $or: [
          { username: identifier },
          { slug: identifier } 
        ]
      };

    const user = await User.findOne(query).select("-password");
    if (!user) {
      throw new AppError("User not found", 404);
    }
    return user;
  }

  public async updateUser(
    userId: string,
    updateData: IUserUpdate,
  ): Promise<IUser | null> {
    if ((updateData as any).password) {
      delete (updateData as any).password;
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { $set: updateData },
      { new: true, runValidators: true },
    ).select("-password");

    if (!user) {
      throw new AppError("User not found", 404);
    }

    return user;
  }

  public async getUsers(queryString: ParsedQs) {
    const page = parseInt(queryString.page as string, 10) || 1;
    const limit = parseInt(queryString.limit as string, 10) || 10;

    const baseQuery = User.find().select("-password");
    const countQuery = User.find();

    const features = new QueryFeatures(baseQuery, queryString)
      .filter()
      .sort()
      .limitFields()
      .paginate();

    const countFeatures = new QueryFeatures(countQuery, queryString).filter();

    const [users, total] = await Promise.all([
      features.query.lean(),
      countFeatures.query.countDocuments(),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      users,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }

  
  public async toggleFavoriteProperty(
    userId: string,
    propertyId: string,
  ): Promise<{ isFavorite: boolean; message: string }> {
    
    const property = await Property.findById(propertyId);
    if (!property) {
      throw new AppError("Property not found", 404);
    }

    
    const user = await User.findById(userId);
    if (!user) {
      throw new AppError("User not found", 404);
    }

    const propertyObjectId = new Types.ObjectId(propertyId);
    const favoriteIndex = user.favoriteProperties.findIndex(
      (fav) => fav.toString() === propertyId,
    );

    if (favoriteIndex === -1) {
      
      user.favoriteProperties.push(propertyObjectId);
      await user.save();
      return {
        isFavorite: true,
        message: "Property added to favorites",
      };
    } else {
      
      user.favoriteProperties.splice(favoriteIndex, 1);
      await user.save();
      return {
        isFavorite: false,
        message: "Property removed from favorites",
      };
    }
  }

  
  public async getFavoriteProperties(userId: string) {
    const user = await User.findById(userId).populate({
      path: "favoriteProperties",
      select: "-__v",
    });

    if (!user) {
      throw new AppError("User not found", 404);
    }

    return user.favoriteProperties || [];
  }

  
  public async verifyPhone(
    userId: string,
    idToken: string
  ): Promise<IUser | null> {
    const { firebaseAdmin } = await import("../../shared/utils/firebaseAdmin");
    if (!firebaseAdmin) {
      throw new AppError("Firebase Admin SDK is not initialized", 500);
    }

    try {
      
      const decodedToken = await firebaseAdmin.auth().verifyIdToken(idToken);
      const { uid, phone_number } = decodedToken;

      if (!phone_number) {
        throw new AppError("Token does not contain a phone number", 400);
      }

      
      const user = await User.findByIdAndUpdate(
        userId,
        {
          $set: {
            isPhoneVerified: true,
            firebaseUid: uid,
            phone: phone_number, 
          },
        },
        { new: true }
      ).select("-password");

      if (!user) {
        throw new AppError("User not found", 404);
      }

      return user;
    } catch (error: any) {
      console.error("Firebase ID token verification failed:", error);
      throw new AppError(`Verification failed: ${error.message}`, 400);
    }
  }
}

export const userService = new UserService();

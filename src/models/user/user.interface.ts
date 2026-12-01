import { Document, Types } from "mongoose";

export type UserRole = "tenant" | "landlord" | "admin" | "support";
export type UserStatus = "active" | "blocked" | "deleted";

export interface IUser extends Document {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  username: string;
  email: string;
  password: string;
  role: UserRole;
  phoneNumber?: string;
  avatar?: string;
  gender?: "male" | "female" | "other";
  emergencyContact?: {
    name: string;
    relationship: string;
    phoneNumber: string;
  };
  permanentAddress?: string;
  nidNumber?: string;
  verificationStatus: "pending" | "verified" | "rejected";
  verificationNotes?: string;

  refreshToken?: string;
  isEmailVerified: boolean;
  emailVerificationToken?: string;
  emailVerificationExpires?: Date;
  passwordResetToken?: string;
  passwordResetExpires?: Date;


  isActive: boolean;
  isOnline?: boolean;
  lastActive?: Date;
  isDeleted: boolean;
  deletedAt?: Date;
  isPhoneVerified: boolean;
  firebaseUid?: string;
  lastLogin?: Date;
  fcmToken?: string;
  purchasedProperties: Types.ObjectId[];

  documents: {
    name: string;
    type: string;
    url: string;
    verifiedAt: Date;
  }[];


  favoriteProperties: Types.ObjectId[];

  createdAt: Date;
  updatedAt: Date;


  comparePassword(candidatePassword: string): Promise<boolean>;
}

export interface IUserResponse {
  id: string;
  name: string;
  username: string;
  email: string;
  role: UserRole;
  phoneNumber?: string;
  avatar?: string;
  gender?: "male" | "female" | "other";
  isEmailVerified: boolean;
  isActive: boolean;
  isOnline?: boolean;
  lastActive?: Date;
  isPhoneVerified: boolean;
  isDeleted?: boolean;
  lastLogin?: Date;
  createdAt: Date;
  updatedAt: Date;
}


export interface IUserCreate {
  name: string;
  email: string;
  password: string;
  role: "tenant" | "landlord" | "admin" | "support";
  phoneNumber?: string;
  gender?: "male" | "female" | "other";
}

export interface IUserUpdate {
  name?: string;
  avatar?: string;
  gender?: "male" | "female" | "other";
}

export type UserDocument = IUser & Document;

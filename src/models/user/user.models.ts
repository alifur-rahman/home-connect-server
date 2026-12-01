import bcryptjs from "bcryptjs";
import mongoose, { Model, Schema, models } from "mongoose";
import { IUser } from "./user.interface";

import { getUniqueSlug } from "../../shared/utils/getUniqueSlug";

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      maxlength: [100, "Name cannot exceed 100 characters"],
    },
    slug: {
      type: String,
      unique: true,
      index: true,
    },
    username: {
      type: String,
      unique: true,
      index: true,
      immutable: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      validate: {
        validator: function (email: string) {
          return /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/.test(email);
        },
        message: "Please enter a valid email",
      },
    },

    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [6, "Password must be at least 6 characters"],
      select: false,
    },
    role: {
      type: String,
      enum: ["tenant", "landlord", "admin", "support"],
      default: "tenant",
    },
    phoneNumber: {
      type: String,
      trim: true,
      validate: {
        validator: function (this: any, phoneNumber: string) {
          // Skip validation for admin roles
          if (this.role && ['admin', 'super-admin', 'support'].includes(this.role)) {
            return true;
          }

          if (!phoneNumber) return true;

          const cleanedPhone = phoneNumber.replace(/[\s\-()]/g, '');

          return /^(\+?[1-9]\d{1,14}|0\d{9,10})$/.test(cleanedPhone);
        },
        message: "Invalid phone number format.",
      },
    },
    avatar: {
      type: String,
      default: null,
    },
    gender: {
      type: String,
      enum: ["male", "female", "other"],
      default: "male",
    },
    emergencyContact: {
      name: { type: String, trim: true },
      relationship: { type: String, trim: true },
      phoneNumber: { type: String, trim: true },
    },
    permanentAddress: {
      type: String,
      trim: true,
      maxlength: [200, "Permanent address cannot exceed 200 characters"],
    },
    nidNumber: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    verificationStatus: {
      type: String,
      enum: ["pending", "verified", "rejected"],
      default: "pending",
    },
    verificationNotes: {
      type: String,
      trim: true,
    },


    refreshToken: {
      type: String,
      select: false,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    emailVerificationToken: {
      type: String,
      select: false,
    },
    emailVerificationExpires: {
      type: Date,
      select: false,
    },
    passwordResetToken: {
      type: String,
      select: false,
    },
    passwordResetExpires: {
      type: Date,
      select: false,
    },


    isActive: {
      type: Boolean,
      default: true,
    },
    isOnline: {
      type: Boolean,
      default: false,
    },
    lastActive: {
      type: Date,
      default: Date.now,
    },


    isDeleted: {
      type: Boolean,
      default: false,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    lastLogin: {
      type: Date,
      default: null,
    },
    isPhoneVerified: {
      type: Boolean,
      default: false,
    },
    firebaseUid: {
      type: String,
      trim: true,
      index: true,
    },
    fcmToken: {
      type: String,
      trim: true,
    },


    favoriteProperties: [
      {
        type: Schema.Types.ObjectId,
        ref: "Property",
      },
    ],

    purchasedProperties: [
      {
        type: Schema.Types.ObjectId,
        ref: "Property",
      },
    ],
    documents: [
      {
        name: { type: String, required: true },
        type: { type: String, required: true },
        url: { type: String, required: true },
        verifiedAt: { type: Date, required: true },
      },
    ],
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: function (doc, ret: any) {
        ret.id = ret._id?.toString() || doc._id?.toString() || doc.id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      virtuals: true,
      transform: function (doc, ret: any) {
        ret.id = ret._id?.toString() || doc._id?.toString() || doc.id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  },
);



userSchema.index({ role: 1 });
userSchema.index({ isActive: 1 });
userSchema.index({ isDeleted: 1 });
userSchema.index({ role: 1, isDeleted: 1 });
// userSchema.index({ username: 1 }, { unique: true }); // Removed duplicate index



userSchema.pre("save", async function (next) {
  const user = this as any as IUser;


  if (user.isNew || !user.username) {
    try {

      const baseSlug = user.name
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, "")
        .replace(/[\s_-]+/g, "-")
        .replace(/^-+|-+$/g, "");


      const randomSuffix = Math.floor(10000 + Math.random() * 90000);


      let candidateUsername = `${baseSlug}-${randomSuffix}`;






      let exists = await mongoose.models.User.findOne({ username: candidateUsername });
      let attempts = 0;
      while (exists && attempts < 5) {
        const newSuffix = Math.floor(10000 + Math.random() * 90000);
        candidateUsername = `${baseSlug}-${newSuffix}`;
        exists = await mongoose.models.User.findOne({ username: candidateUsername });
        attempts++;
      }

      user.username = candidateUsername;

    } catch (error: any) {
      return next(error);
    }
  }


  if (this.isModified("name") || !user.slug) {
    try {
      user.slug = await getUniqueSlug(User, user.name, user._id?.toString());
    } catch (error: any) {
      return next(error);
    }
  }
  next();
});


userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const user = this as any as IUser;

  try {
    const salt = await bcryptjs.genSalt(12);
    user.password = await bcryptjs.hash(user.password, salt);
    next();
  } catch (error: any) {
    next(error);
  }
});


userSchema.methods.comparePassword = async function (
  candidatePassword: string,
): Promise<boolean> {
  const user = this as any as IUser;
  return bcryptjs.compare(candidatePassword, user.password);
};

export const User: Model<IUser> =
  models.User || mongoose.model<IUser>("User", userSchema);

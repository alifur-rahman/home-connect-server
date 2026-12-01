import { Schema, model } from "mongoose";
import { ISiteSettings } from "./settings.interface";

const siteSettingsSchema = new Schema<ISiteSettings>(
  {
    siteName: { type: String, required: true },
    siteDescription: { type: String, required: true },
    siteUrl: { type: String, required: true },
    contactEmail: { type: String, required: true },
    contactPhone: { type: String, required: true },

    
    enableRegistration: { type: Boolean, default: true },
    enableEmailVerification: { type: Boolean, default: true },
    enableTwoFactorAuth: { type: Boolean, default: false },
    enableMaintenanceMode: { type: Boolean, default: false },

    
    currency: { type: String, default: "BDT" },
    paymentGateway: { type: String, default: "stripe" },
    escrowEnabled: { type: Boolean, default: true },
    escrowDuration: { type: Number, default: 48 },

    
    emailNotifications: { type: Boolean, default: true },
    smsNotifications: { type: Boolean, default: false },
    pushNotifications: { type: Boolean, default: true },

    
    minPasswordLength: { type: Number, default: 8 },
    requireStrongPassword: { type: Boolean, default: true },
    sessionTimeout: { type: Number, default: 30 },
  },
  {
    timestamps: true,
  }
);


export const SiteSettings = model<ISiteSettings>("SiteSettings", siteSettingsSchema);

export interface ISiteSettings {
  siteName: string;
  siteDescription: string;
  siteUrl: string;
  contactEmail: string;
  contactPhone: string;

  
  enableRegistration: boolean;
  enableEmailVerification: boolean;
  enableTwoFactorAuth: boolean;
  enableMaintenanceMode: boolean;

  
  currency: string;
  paymentGateway: string;
  escrowEnabled: boolean;
  escrowDuration: number;

  
  emailNotifications: boolean;
  smsNotifications: boolean;
  pushNotifications: boolean;

  
  minPasswordLength: number;
  requireStrongPassword: boolean;
  sessionTimeout: number;
}

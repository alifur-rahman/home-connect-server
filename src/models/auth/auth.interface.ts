
export interface ILoginRequest {
  email?: string;
  phoneNumber?: string;
  password: string;
}
export interface IRegisterRequest {
  name: string;
  email: string;
  password: string;
  role: "tenant" | "landlord" | "admin" | "support";
  phoneNumber?: string;
  avatar?: string;
}

export interface ISyncUserRequest {
  name?: string;
  email: string;
  phoneNumber?: string;
  avatar?: string;
  firebaseUid: string;
  role?: string;
}

export interface IAuthResponse {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    avatar?: string | null;
    phoneNumber?: string;
    isEmailVerified?: boolean;
  };
  token: string;
  expiresIn: string;
  refreshToken?: string;
  firebaseCustomToken?: string;
}

export interface ITokenPayload {
  userId: string;
  email: string;
  role: string;
  isEmailVerified: boolean;
}

export interface IForgotPasswordRequest {
  email: string;
}

export interface IResetPasswordRequest {
  token: string;
  password: string;
}

export interface IChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface IVerifyEmailRequest {
  email: string;
  otp: string;
}

export interface IUpdateProfileRequest {
  name?: string;
  avatar?: string;
}

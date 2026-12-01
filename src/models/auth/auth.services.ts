import bcryptjs from "bcryptjs";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import JWT_CONFIG from "../../shared/config/jwt.config";
import { AppError } from "../../shared/utils/AppError";
import { emailService } from "../../shared/utils/email";
import { firebaseAdmin } from "../../shared/utils/firebaseAdmin";
import { User } from "../user/user.models";
import {
  IAuthResponse,
  IChangePasswordRequest,
  IForgotPasswordRequest,
  ILoginRequest,
  IRegisterRequest,
  IResetPasswordRequest,
  ISyncUserRequest,
  ITokenPayload,
  IUpdateProfileRequest
} from "./auth.interface";
import { authResponseSchema, messageResponseSchema } from "./auth.validation";

export class AuthService {

  private generateToken(payload: ITokenPayload): {
    token: string;
    expiresIn: string;
  } {
    const token = jwt.sign(payload, JWT_CONFIG.access.secret, {
      expiresIn: JWT_CONFIG.access.expiresIn,
    } as jwt.SignOptions);
    return {
      token,
      expiresIn: JWT_CONFIG.access.expiresIn,
    };
  }


  private generateRefreshToken(payload: ITokenPayload): string {
    return jwt.sign(payload, JWT_CONFIG.refresh.secret, {
      expiresIn: JWT_CONFIG.refresh.expiresIn,
    } as jwt.SignOptions);
  }

  async syncUser(
    userData: ISyncUserRequest,
    idToken: string,
  ): Promise<IAuthResponse> {
    try {
      if (!firebaseAdmin) {
        throw new AppError("Firebase Admin not initialized", 500);
      }

      const decodedToken = await firebaseAdmin.auth().verifyIdToken(idToken);
      const { uid, email, picture, email_verified, phone_number } = decodedToken;

      // Find user by UID or email or phone number
      const queryArr: any[] = [{ firebaseUid: uid }];
      if (email) queryArr.push({ email });
      if (phone_number) queryArr.push({ phoneNumber: phone_number });
      if (userData.email) queryArr.push({ email: userData.email });
      if (userData.phoneNumber) queryArr.push({ phoneNumber: userData.phoneNumber });

      let user = await User.findOne({ $or: queryArr }).select("+password +isActive +refreshToken");

      if (!user) {
        // Create new user

        // Check verification for phone number before create
        if (userData.phoneNumber) {
          const phoneExists = await User.findOne({ phoneNumber: userData.phoneNumber });
          if (phoneExists) {
            throw new AppError("User already exists with this phone number", 409);
          }
        }

        // Generate a random secure password since we're using Firebase Auth

        const randomPassword =
          crypto.randomBytes(16).toString("hex") + "Aa1$";

        user = await User.create({
          name: userData.name || decodedToken.name || "User",
          email: email || userData.email || `user_${uid}@placeholder.com`,
          firebaseUid: uid,
          phoneNumber: phone_number || userData.phoneNumber,
          avatar: userData.avatar || picture,
          role: userData.role || "tenant",
          isEmailVerified: email_verified || false,
          password: randomPassword,
          isPhoneVerified: !!phone_number,
          isActive: true,
        });

        // Sync missing info back to Firebase if needed
        if (firebaseAdmin && (!email || !phone_number)) {
          try {
            await firebaseAdmin.auth().updateUser(uid, {
              email: user.email,
              phoneNumber: user.phoneNumber || undefined,
              displayName: user.name,
            });
          } catch (fbSyncError) {
            console.warn("Failed to sync new user details back to Firebase:", fbSyncError);
          }
        }
      } else {
        // Update existing user
        let isModified = false;
        if (!user.firebaseUid) {
          user.firebaseUid = uid;
          isModified = true;
        }
        // Only update avatar if not present or explicitly requested? 
        // For now, let's leave avatar unless it's null
        if (!user.avatar && (userData.avatar || picture)) {
          user.avatar = userData.avatar || picture;
          isModified = true;
        }

        if (email_verified && !user.isEmailVerified) {
          user.isEmailVerified = true;
          isModified = true;
        }

        if (isModified) {
          await User.findByIdAndUpdate(user._id, {
            firebaseUid: user.firebaseUid,
            avatar: user.avatar,
            isEmailVerified: user.isEmailVerified,
            phoneNumber: user.phoneNumber,
          });

          // Update Firebase if Mongo has more info
          if (firebaseAdmin && user.firebaseUid) {
            try {
              const fbUser = await firebaseAdmin.auth().getUser(user.firebaseUid);
              const updates: any = {};
              if (!fbUser.email && user.email) updates.email = user.email;
              if (!fbUser.phoneNumber && user.phoneNumber) updates.phoneNumber = user.phoneNumber;
              if (!fbUser.displayName && user.name) updates.displayName = user.name;

              if (Object.keys(updates).length > 0) {
                await firebaseAdmin.auth().updateUser(user.firebaseUid, updates);
                console.log(`✅ Firebase profile updated during sync for: ${user.email}`);
              }
            } catch (fbUpdateErr) {
              console.warn("Failed to update Firebase profile during syncUser:", fbUpdateErr);
            }
          }
        }
      }

      if (!user.isActive) {
        throw new AppError("Account has been deactivated", 403);
      }

      const tokenPayload = {
        userId: user._id.toString(),
        email: user.email,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
      };

      const { token } = this.generateToken(tokenPayload);
      const refreshToken = this.generateRefreshToken(tokenPayload);

      await User.findByIdAndUpdate(user._id, {
        refreshToken,
        lastLogin: new Date(),
      });

      const authResponse: IAuthResponse = {
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          avatar: user.avatar,
          phoneNumber: user.phoneNumber,
          isEmailVerified: user.isEmailVerified,
        },
        token,
        expiresIn: JWT_CONFIG.access.expiresIn,
        refreshToken,
      };

      return authResponseSchema.parse(authResponse);
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      console.error("Sync User Error:", error);
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      throw new AppError(`Failed to sync user with Firebase: ${errorMessage}`, 500);
    }
  }


  async register(userData: IRegisterRequest): Promise<IAuthResponse> {
    try {

      if (userData.role === "admin") {
        throw new AppError(
          "Forbidden: Admin roles cannot be registered publicly",
          403,
        );
      }


      const safeRole = userData.role === "landlord" ? "landlord" : "tenant";
      userData.role = safeRole;

      const existingUser = await User.findOne({ email: userData.email });
      if (existingUser) {
        throw new AppError("User already exists with this email", 409);
      }

      if (userData.phoneNumber) {
        const existingPhone = await User.findOne({ phoneNumber: userData.phoneNumber });
        if (existingPhone) {
          throw new AppError("User already exists with this phone number", 409);
        }
      }


      if (userData.phoneNumber) {

        const cleanedPhone = userData.phoneNumber.replace(/[\s\-()]/g, '');





        const phoneRegex = /^(\+?[1-9]\d{1,14}|0\d{9,10})$/;

        if (!phoneRegex.test(cleanedPhone)) {
          throw new AppError("Invalid phone number format. Use format: +8801712345678 or 01712345678", 400);
        }


        if (cleanedPhone.startsWith('0') && cleanedPhone.length >= 10) {
          userData.phoneNumber = '+880' + cleanedPhone.substring(1);
        } else if (!cleanedPhone.startsWith('+')) {

          userData.phoneNumber = '+' + cleanedPhone;
        } else {
          userData.phoneNumber = cleanedPhone;
        }
      }

      const refreshToken = this.generateRefreshToken({
        userId: "",
        email: userData.email,
        role: userData.role,
        isEmailVerified: false,
      });
      const emailVerificationToken = Math.floor(100000 + Math.random() * 900000).toString();
      const emailVerificationExpires = new Date(
        Date.now() + 24 * 60 * 60 * 1000,
      );

      let firebaseUid: string | undefined;

      if (firebaseAdmin) {
        try {
          const firebaseUser = await firebaseAdmin.auth().createUser({
            email: userData.email,
            password: userData.password,
            displayName: userData.name,
            phoneNumber: userData.phoneNumber,
          });
          firebaseUid = firebaseUser.uid;
        } catch (fbError: any) {
          console.warn("Firebase user creation failed or user already exists:", fbError.message);
          // If user exists in Firebase but not in DB, we try to get the existing UID
          // and UPDATE it with the new info (like email if missing)
          let existingFbUser;
          if (fbError.code === "auth/email-already-exists") {
            existingFbUser = await firebaseAdmin.auth().getUserByEmail(userData.email);
          } else if (fbError.code === "auth/phone-number-already-exists") {
            existingFbUser = await firebaseAdmin.auth().getUserByPhoneNumber(userData.phoneNumber!);
          }

          if (existingFbUser) {
            firebaseUid = existingFbUser.uid;
            // Repair Firebase record with missing info
            try {
              const updates: any = {};
              if (!existingFbUser.email) updates.email = userData.email;
              if (!existingFbUser.phoneNumber && userData.phoneNumber) updates.phoneNumber = userData.phoneNumber;
              if (userData.password) updates.password = userData.password;

              if (Object.keys(updates).length > 0) {
                await firebaseAdmin.auth().updateUser(firebaseUid, updates);
                console.log(`✅ Repaired Firebase record for UID: ${firebaseUid}`);
              }
            } catch (repairErr) {
              console.warn("Failed to repair Firebase record during registration:", repairErr);
            }
          }
        }
      }

      const user = await User.create({
        ...userData,
        firebaseUid,
        refreshToken,
        emailVerificationToken,
        emailVerificationExpires,
        isEmailVerified: false,
        isActive: true,
      });

      const tokenPayload = {
        userId: user._id.toString(),
        email: user.email,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
      };

      const { token, expiresIn } = this.generateToken(tokenPayload);

      try {
        await emailService.sendVerificationEmail(
          user.email,
          emailVerificationToken,
        );
      } catch (emailError) {
        console.warn("Failed to send verification email:", emailError);
      }

      const authResponse: IAuthResponse = {
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          avatar: user.avatar,
          phoneNumber: user.phoneNumber,
          isEmailVerified: user.isEmailVerified,
        },
        token,
        expiresIn,
        refreshToken,
      };

      return authResponseSchema.parse(authResponse);
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError("Registration failed", 500);
    }
  }

  async login(loginData: ILoginRequest): Promise<IAuthResponse> {
    try {
      const { email, phoneNumber, password } = loginData;

      const query: any = {};
      if (email) query.email = email;
      if (phoneNumber) query.phoneNumber = phoneNumber;

      const user = await User.findOne(query).select(
        "+password +isActive +refreshToken",
      );

      if (!user) {
        throw new AppError("Invalid email, phone number or password", 401);
      }


      if (!user.isActive) {
        throw new AppError("Account has been deactivated", 403);
      }

      const isPasswordValid = await user.comparePassword(password);

      if (!isPasswordValid) {
        throw new AppError("Invalid email, phone number or password", 401);
      }


      const tokenPayload = {
        userId: user._id.toString(),
        email: user.email,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
      };

      const { token } = this.generateToken(tokenPayload);
      const refreshToken = this.generateRefreshToken(tokenPayload);

      await User.findByIdAndUpdate(user._id, {
        refreshToken,
        lastLogin: new Date(),
      });

      let firebaseCustomToken: string | undefined;
      if (firebaseAdmin && user.firebaseUid) {
        try {
          firebaseCustomToken = await firebaseAdmin.auth().createCustomToken(user.firebaseUid);
        } catch (fbError) {
          console.warn("Failed to generate Firebase custom token:", fbError);
        }
      }

      const authResponse: IAuthResponse = {
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          avatar: user.avatar,
          phoneNumber: user.phoneNumber,
          isEmailVerified: user.isEmailVerified,
        },
        token,
        expiresIn: JWT_CONFIG.access.expiresIn,
        refreshToken,
        firebaseCustomToken,
      };

      return authResponseSchema.parse(authResponse);
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError("Login failed", 500);
    }
  }


  async refreshToken(refreshToken: string): Promise<IAuthResponse> {
    try {

      const decoded = jwt.verify(
        refreshToken,
        JWT_CONFIG.refresh.secret,
      ) as ITokenPayload;


      const user = await User.findOne({
        _id: decoded.userId,
        refreshToken,
      });

      if (!user) {
        throw new AppError("Invalid refresh token", 401);
      }


      const tokenPayload = {
        userId: user._id.toString(),
        email: user.email,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
      };

      const { token, expiresIn } = this.generateToken(tokenPayload);
      const newRefreshToken = this.generateRefreshToken(tokenPayload);


      await User.findByIdAndUpdate(user._id, {
        refreshToken: newRefreshToken,
      });

      const authResponse: IAuthResponse = {
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          avatar: user.avatar,
          phoneNumber: user.phoneNumber,
          isEmailVerified: user.isEmailVerified,
        },
        token,
        expiresIn: JWT_CONFIG.access.expiresIn,
        refreshToken: newRefreshToken,
      };

      return authResponseSchema.parse(authResponse);
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      if (error instanceof jwt.JsonWebTokenError) {
        throw new AppError("Invalid refresh token", 401);
      }
      if (error instanceof jwt.TokenExpiredError) {
        throw new AppError("Refresh token expired", 401);
      }
      throw new AppError("Failed to refresh token", 500);
    }
  }


  async forgotPassword(
    emailData: IForgotPasswordRequest,
  ): Promise<{ message: string }> {
    try {
      const user = await User.findOne({ email: emailData.email });
      if (!user) {
        return { message: "If the email exists, a reset link has been sent" };
      }


      const resetToken = Math.floor(100000 + Math.random() * 900000).toString(); // Changed to 6-digit OTP
      const resetTokenExpires = new Date(Date.now() + 60 * 60 * 1000);

      user.passwordResetToken = resetToken;
      user.passwordResetExpires = resetTokenExpires;
      await user.save();

      try {
        await emailService.sendPasswordResetEmail(user.email, resetToken);
      } catch (emailError) {
        console.warn("Failed to send password reset email:", emailError);
      }

      return messageResponseSchema.parse({
        message: "If the email exists, a reset link has been sent",
      });
    } catch (error) {
      throw new AppError("Failed to process forgot password request", 500);
    }
  }


  async resetPassword(
    resetData: IResetPasswordRequest,
  ): Promise<{ message: string }> {
    try {

      const user = await User.findOne({
        passwordResetToken: resetData.token,
        passwordResetExpires: { $gt: new Date() },
      }).select("+password");

      if (!user) {
        throw new AppError("Invalid or expired reset token", 400);
      }


      user.password = resetData.password;
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      await user.save();

      // Sync with Firebase
      if (firebaseAdmin && user.firebaseUid) {
        try {
          await firebaseAdmin.auth().updateUser(user.firebaseUid, {
            password: resetData.password,
          });
          console.log(`✅ Firebase password updated for user: ${user.email}`);
        } catch (fbError) {
          console.warn("⚠️ Failed to sync password to Firebase:", fbError);
        }
      }

      return messageResponseSchema.parse({
        message: "Password reset successfully",
      });
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError("Failed to reset password", 500);
    }
  }


  async changePassword(
    userId: string,
    passwordData: IChangePasswordRequest,
  ): Promise<{ message: string }> {
    try {
      const user = await User.findById(userId).select("+password");
      if (!user) {
        throw new AppError("User not found", 404);
      }


      const isCurrentPasswordValid = await bcryptjs.compare(
        passwordData.currentPassword,
        user.password,
      );

      if (!isCurrentPasswordValid) {
        throw new AppError("Current password is incorrect", 400);
      }


      user.password = passwordData.newPassword;
      await user.save();

      // Sync with Firebase
      if (firebaseAdmin && user.firebaseUid) {
        try {
          await firebaseAdmin.auth().updateUser(user.firebaseUid, {
            password: passwordData.newPassword,
          });
          console.log(`✅ Firebase password updated for user: ${user.email}`);
        } catch (fbError) {
          console.warn("⚠️ Failed to sync password to Firebase:", fbError);
        }
      }

      return messageResponseSchema.parse({
        message: "Password changed successfully",
      });
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError("Failed to change password", 500);
    }
  }


  async verifyEmail(data: any): Promise<IAuthResponse> {
    const { email, otp } = data;
    try {
      const user = await User.findOne({
        email,
        emailVerificationToken: otp,
        emailVerificationExpires: { $gt: new Date() },
      }).select("+password +isActive +refreshToken");

      if (!user) {
        throw new AppError("Invalid or expired verification code", 400);
      }

      const tokenPayload = {
        userId: user._id.toString(),
        email: user.email,
        role: user.role,
        isEmailVerified: true,
      };

      const { token } = this.generateToken(tokenPayload);
      const refreshToken = this.generateRefreshToken(tokenPayload);

      await User.findByIdAndUpdate(user._id, {
        isEmailVerified: true,
        emailVerificationToken: undefined,
        emailVerificationExpires: undefined,
        refreshToken: refreshToken,
        lastLogin: new Date(),
      });


      try {
        await emailService.sendWelcomeEmail(user.email, user.name);
      } catch (emailError) {
        console.warn("Failed to send welcome email:", emailError);
      }

      const authResponse: IAuthResponse = {
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          avatar: user.avatar,
          phoneNumber: user.phoneNumber,
          isEmailVerified: user.isEmailVerified,
        },
        token,
        expiresIn: JWT_CONFIG.access.expiresIn,
        refreshToken,
      };

      return authResponseSchema.parse(authResponse);
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError("Email verification failed", 500);
    }
  }

  async resendVerificationEmail(email: string): Promise<{ message: string }> {
    try {
      const user = await User.findOne({ email });

      if (!user) {
        throw new AppError("User not found", 404);
      }

      if (user.isEmailVerified) {
        throw new AppError("Email already verified", 400);
      }

      const emailVerificationToken = Math.floor(100000 + Math.random() * 900000).toString();
      const emailVerificationExpires = new Date(
        Date.now() + 24 * 60 * 60 * 1000,
      );

      await User.findByIdAndUpdate(user._id, {
        emailVerificationToken,
        emailVerificationExpires,
      });


      await emailService.sendVerificationEmail(
        user.email,
        emailVerificationToken,
      );

      return { message: "Verification email sent successfully" };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError("Failed to resend verification email", 500);
    }
  }


  async updateProfile(
    userId: string,
    profileData: IUpdateProfileRequest,
  ): Promise<IAuthResponse["user"]> {
    try {
      const user = await User.findByIdAndUpdate(
        userId,
        {
          $set: profileData,
        },
        {
          new: true,
          runValidators: true,
        },
      );

      if (!user) {
        throw new AppError("User not found", 404);
      }

      const userResponse = {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        phoneNumber: user.phoneNumber,
      };

      return authResponseSchema.shape.user.parse(userResponse);
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError("Failed to update profile", 500);
    }
  }


  async logout(userId: string): Promise<{ message: string }> {
    try {
      await User.findByIdAndUpdate(userId, {
        $unset: { refreshToken: 1 },
      });

      return messageResponseSchema.parse({
        message: "Logged out successfully",
      });
    } catch (error) {
      throw new AppError("Failed to logout", 500);
    }
  }
}

export const authService = new AuthService();

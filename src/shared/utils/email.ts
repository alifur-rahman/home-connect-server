import nodemailer from "nodemailer";
import { AppError } from "./AppError";

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
}

class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || "587"),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS?.replace(/\s+/g, ""),
      },
    });
  }

  async sendEmail(options: EmailOptions): Promise<void> {
    try {
      const mailOptions = {
        from: process.env.SMTP_FROM || "HomeConnect <noreply@homeconnect.com>",
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
      };

      if (process.env.NODE_ENV === "development") {
        console.log("=== EMAIL DEBUG START ===");
        console.log(`📧 Sending to: ${options.to}`);
        console.log(`📝 Subject: ${options.subject}`);
        console.log("=== EMAIL DEBUG END ===");
      }

      const info = await this.transporter.sendMail(mailOptions);
      console.log(`✅ Email sent successfully to: ${options.to}`);
      console.log(`🆔 Message ID: ${info.messageId}`);
      if (info.response) {
        console.log(`DATA SMTP Response: ${info.response}`);
      }
    } catch (error: any) {
      console.error("❌ FAIL-SAFE EMAIL LOG:");
      console.error(`Error Code: ${error.code}`);
      console.error(`Error Command: ${error.command}`);
      console.error(`Error Response: ${error.response}`);
      console.error(`Error Message: ${error.message}`);

      // Don't swallow the error, still throw it so the controller knows
      throw new AppError(`Email delivery failed: ${error.message}`, 500);
    }
  }

  async sendVerificationEmail(email: string, otp: string): Promise<void> {
    await this.sendEmail({
      to: email,
      subject: "Verify Your Email - HomeConnect",
      html: `
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                .container { max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif; }
                .otp-box { 
                    background-color: #f4f4f4; 
                    border: 2px dashed #007bff; 
                    padding: 20px; 
                    text-align: center; 
                    font-size: 32px; 
                    font-weight: bold; 
                    letter-spacing: 5px; 
                    margin: 30px 0; 
                    color: #333;
                }
                .footer { margin-top: 20px; font-size: 12px; color: #666; }
            </style>
        </head>
        <body>
            <div class="container">
                <h2>Verify Your Email 📧</h2>
                <p>Thank you for registering with HomeConnect. Use the following One-Time Password (OTP) to verify your email address:</p>
                
                <div class="otp-box">
                    ${otp}
                </div>
                
                <p>This code is valid for 24 hours.</p>
                
                <div class="footer">
                    <p>If you didn't create an account with HomeConnect, please ignore this email.</p>
                </div>
            </div>
        </body>
        </html>
      `,
      text: `Your Verification Code is: ${otp}`,
    });
  }

  async sendPasswordResetEmail(email: string, token: string): Promise<void> {
    const resetUrl = `${process.env.CLIENT_URL || "http://localhost:3000"}/reset-password?token=${token}`;

    await this.sendEmail({
      to: email,
      subject: "Reset Your Password - HomeConnect",
      html: `
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                .container { max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif; }
                .button { display: inline-block; padding: 12px 24px; background-color: #dc3545; color: white; text-decoration: none; border-radius: 4px; }
                .footer { margin-top: 20px; font-size: 12px; color: #666; }
            </style>
        </head>
        <body>
            <div class="container">
                <h2>Password Reset Request</h2>
                <p>You requested to reset your password for your HomeConnect account. Click the button below to reset your password:</p>
                
                <div style="text-align: center; margin: 30px 0;">
                    <a href="${resetUrl}" class="button">Reset Password</a>
                </div>
                
                <p>Or copy and paste this link in your browser:</p>
                <p>${resetUrl}</p>
                
                <div class="footer">
                    <p>This reset link will expire in 1 hour.</p>
                    <p>If you didn't request a password reset, please ignore this email and your password will remain unchanged.</p>
                </div>
            </div>
        </body>
        </html>
      `,
      text: `Reset your password by clicking: ${resetUrl}`,
    });
  }

  async sendWelcomeEmail(email: string, name: string): Promise<void> {
    await this.sendEmail({
      to: email,
      subject: "Welcome to HomeConnect!",
      html: `
        <!DOCTYPE html>
        <html>
        <head>
            <style>
                .container { max-width: 600px; margin: 0 auto; padding: 20px; font-family: Arial, sans-serif; }
            </style>
        </head>
        <body>
            <div class="container">
                <h2>Welcome to HomeConnect, ${name}! 🎉</h2>
                <p>Your account has been successfully verified and you're now part of our community.</p>
                <p>You can now:</p>
                <ul>
                    <li>Browse available properties</li>
                    <li>Save your favorite listings</li>
                    <li>Contact landlords directly</li>
                    <li>Manage your profile</li>
                </ul>
                <p>Start exploring now and find your perfect home!</p>
                <div class="footer">
                    <p>Happy house hunting!</p>
                    <p>The HomeConnect Team</p>
                </div>
            </div>
        </body>
        </html>
      `,
      text: `Welcome to HomeConnect, ${name}! Your account is now verified. Start exploring properties now!`,
    });
  }
}

export const emailService = new EmailService();


export const sendEmail = emailService.sendEmail.bind(emailService);
export const sendVerificationEmail =
  emailService.sendVerificationEmail.bind(emailService);
export const sendPasswordResetEmail =
  emailService.sendPasswordResetEmail.bind(emailService);

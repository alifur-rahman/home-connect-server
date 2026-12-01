

import { Types } from "mongoose";
import { AppError } from "../../shared/utils/AppError";
import { EscrowStatus, IPaymentDocument } from "./payment.interface";
import { Payment } from "./payment.model";


const ESCROW_HOLD_DURATION_MS = 48 * 60 * 60 * 1000;

class EscrowService {
  
  async initializeEscrowHold(
    paymentId: string,
  ): Promise<IPaymentDocument | null> {
    const payment = await Payment.findById(paymentId);

    if (!payment) {
      throw new AppError("Payment not found", 404);
    }

    if (payment.status !== "paid") {
      throw new AppError(
        "Payment must be in 'paid' status to initialize escrow",
        400,
      );
    }

    const now = new Date();
    const releaseDate = new Date(now.getTime() + ESCROW_HOLD_DURATION_MS);

    payment.escrowStatus = "held";
    payment.escrowHoldStartedAt = now;
    payment.escrowReleaseDate = releaseDate;

    await payment.save();

    console.log(
      `[ESCROW] Initialized hold for payment ${paymentId}. Release scheduled for: ${releaseDate.toISOString()}`,
    );

    return payment;
  }

  
  async processScheduledReleases(): Promise<{
    processed: number;
    released: number;
    errors: string[];
  }> {
    const now = new Date();

    
    const paymentsToRelease = await Payment.find({
      escrowStatus: "held",
      escrowReleaseDate: { $lte: now },
    });

    const results = {
      processed: paymentsToRelease.length,
      released: 0,
      errors: [] as string[],
    };

    for (const payment of paymentsToRelease) {
      try {
        await this.releaseFunds(payment._id.toString());
        results.released++;
        console.log(`[ESCROW] Released funds for payment ${payment._id}`);
      } catch (error) {
        const errorMsg = `Payment ${payment._id}: ${(error as Error).message}`;
        results.errors.push(errorMsg);
        console.error(`[ESCROW] Error releasing payment:`, errorMsg);
      }
    }

    if (results.processed > 0) {
      console.log(
        `[ESCROW] Processed ${results.processed} payments, released ${results.released}`,
      );
    }

    return results;
  }

  
  async releaseFunds(paymentId: string): Promise<IPaymentDocument | null> {
    const payment = await Payment.findById(paymentId);

    if (!payment) {
      throw new AppError("Payment not found", 404);
    }

    if (payment.escrowStatus !== "held") {
      throw new AppError(
        `Cannot release payment with escrow status: ${payment.escrowStatus}`,
        400,
      );
    }

    payment.escrowStatus = "released";
    payment.escrowReleasedAt = new Date();

    await payment.save();

    
    
    
    

    return payment;
  }

  
  async raiseDispute(
    paymentId: string,
    userId: string,
    reason: string,
  ): Promise<IPaymentDocument | null> {
    const payment = await Payment.findById(paymentId);

    if (!payment) {
      throw new AppError("Payment not found", 404);
    }

    
    const isTenant = payment.tenant.toString() === userId;
    const isLandlord = payment.landlord.toString() === userId;

    if (!isTenant && !isLandlord) {
      throw new AppError("You are not authorized to dispute this payment", 403);
    }

    if (payment.escrowStatus !== "held") {
      throw new AppError(
        `Cannot dispute payment with escrow status: ${payment.escrowStatus}`,
        400,
      );
    }

    payment.escrowStatus = "disputed";
    payment.escrowDisputeReason = reason;
    payment.escrowDisputedAt = new Date();

    await payment.save();

    console.log(
      `[ESCROW] Dispute raised for payment ${paymentId} by user ${userId}`,
    );

    return payment;
  }

  
  async resolveDispute(
    paymentId: string,
    resolution: "release" | "refund",
    adminId: string,
  ): Promise<IPaymentDocument | null> {
    const payment = await Payment.findById(paymentId);

    if (!payment) {
      throw new AppError("Payment not found", 404);
    }

    if (payment.escrowStatus !== "disputed") {
      throw new AppError("Payment is not in disputed status", 400);
    }

    if (resolution === "release") {
      payment.escrowStatus = "released";
      payment.escrowReleasedAt = new Date();
      payment.notes = `${payment.notes || ""}\n[Admin resolved dispute: Released to landlord by ${adminId}]`;
    } else {
      payment.escrowStatus = "refunded";
      payment.status = "refunded";
      payment.notes = `${payment.notes || ""}\n[Admin resolved dispute: Refunded to tenant by ${adminId}]`;
    }

    await payment.save();

    console.log(
      `[ESCROW] Dispute resolved for payment ${paymentId} - Resolution: ${resolution}`,
    );

    return payment;
  }

  
  async refundPayment(
    paymentId: string,
    reason?: string,
  ): Promise<IPaymentDocument | null> {
    const payment = await Payment.findById(paymentId);

    if (!payment) {
      throw new AppError("Payment not found", 404);
    }

    if (payment.escrowStatus === "released") {
      throw new AppError("Cannot refund already released payment", 400);
    }

    payment.escrowStatus = "refunded";
    payment.status = "refunded";
    if (reason) {
      payment.notes = `${payment.notes || ""}\nRefund reason: ${reason}`;
    }

    await payment.save();

    

    return payment;
  }

  
  async getEscrowStatus(paymentId: string): Promise<{
    escrowStatus: EscrowStatus;
    holdStartedAt?: Date;
    releaseDate?: Date;
    releasedAt?: Date;
    timeRemaining?: number; 
    isReleasable: boolean;
  }> {
    const payment = await Payment.findById(paymentId);

    if (!payment) {
      throw new AppError("Payment not found", 404);
    }

    const now = new Date();
    let timeRemaining: number | undefined;
    let isReleasable = false;

    if (payment.escrowStatus === "held" && payment.escrowReleaseDate) {
      timeRemaining = payment.escrowReleaseDate.getTime() - now.getTime();
      isReleasable = timeRemaining <= 0;
    }

    return {
      escrowStatus: payment.escrowStatus,
      holdStartedAt: payment.escrowHoldStartedAt,
      releaseDate: payment.escrowReleaseDate,
      releasedAt: payment.escrowReleasedAt,
      timeRemaining: timeRemaining ? Math.max(0, timeRemaining) : undefined,
      isReleasable,
    };
  }

  
  async getLandlordEscrowPayments(
    landlordId: string,
  ): Promise<IPaymentDocument[]> {
    return Payment.find({
      landlord: new Types.ObjectId(landlordId),
      escrowStatus: "held",
    })
      .populate("property", "title address")
      .populate("tenant", "name email")
      .sort({ escrowReleaseDate: 1 });
  }

  
  async getDisputedPayments(): Promise<IPaymentDocument[]> {
    return Payment.find({ escrowStatus: "disputed" })
      .populate("property", "title address")
      .populate("tenant", "name email")
      .populate("landlord", "name email")
      .sort({ escrowDisputedAt: -1 });
  }

  
  async getEscrowStats(): Promise<{
    totalHeld: number;
    totalHeldAmount: number;
    totalDisputed: number;
    totalDisputedAmount: number;
    releasedToday: number;
    upcomingReleases: number;
  }> {
    const now = new Date();
    const todayStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000);
    const next24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const [heldStats, disputedStats, releasedToday, upcomingReleases] =
      await Promise.all([
        Payment.aggregate([
          { $match: { escrowStatus: "held" } },
          {
            $group: {
              _id: null,
              count: { $sum: 1 },
              totalAmount: { $sum: "$amount" },
            },
          },
        ]),
        Payment.aggregate([
          { $match: { escrowStatus: "disputed" } },
          {
            $group: {
              _id: null,
              count: { $sum: 1 },
              totalAmount: { $sum: "$amount" },
            },
          },
        ]),
        Payment.countDocuments({
          escrowStatus: "released",
          escrowReleasedAt: { $gte: todayStart, $lt: todayEnd },
        }),
        Payment.countDocuments({
          escrowStatus: "held",
          escrowReleaseDate: { $lte: next24Hours },
        }),
      ]);

    return {
      totalHeld: heldStats[0]?.count || 0,
      totalHeldAmount: heldStats[0]?.totalAmount || 0,
      totalDisputed: disputedStats[0]?.count || 0,
      totalDisputedAmount: disputedStats[0]?.totalAmount || 0,
      releasedToday,
      upcomingReleases,
    };
  }
}

export const escrowService = new EscrowService();

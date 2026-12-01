

import { Types } from "mongoose";
import Stripe from "stripe";
import { AppError } from "../../shared/utils/AppError";
import { emailService } from "../../shared/utils/email";
import { getPaymentReceiptTemplate } from "../../shared/utils/emailTemplates";
import { Booking } from "../booking/booking.model";
import { notificationService } from "../notification/notification.service";
import { Property } from "../property/property.model";
import { User } from "../user/user.models";
import {
  ICreateRentPaymentRequest,
  ILandlordEarnings,
  IPaymentFilters,
  IPaymentSummary,
  IUpcomingPayment,
} from "./payment.interface";
import { Payment } from "./payment.model";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2023-10-16" as any,
});

class PaymentService {

  async createRentPayment(
    tenantId: string,
    data: ICreateRentPaymentRequest,
  ): Promise<any> {

    const booking = await Booking.findById(data.bookingId)
      .populate("property", "title address pricePerMonth")
      .populate("landlord", "name email");

    if (!booking) {
      throw new AppError("Booking not found", 404);
    }


    if (booking.tenant.toString() !== tenantId) {
      throw new AppError("You are not authorized to make this payment", 403);
    }


    if (booking.status !== "confirmed") {
      throw new AppError("Booking is not active", 400);
    }


    const existingPayment = await Payment.findOne({
      booking: booking._id,
      type: "rent",
      rentMonth: data.rentMonth,
      status: { $nin: ["cancelled", "failed"] },
    });

    if (existingPayment) {
      throw new AppError("Rent payment for this month already exists", 400);
    }


    const rentMonthDate = new Date(data.rentMonth);
    const dueDate = new Date(
      rentMonthDate.getFullYear(),
      rentMonthDate.getMonth(),
      5,
    );


    const now = new Date();
    const isLate = now > dueDate;
    const lateFee = isLate ? Math.round(data.amount * 0.05) : 0;


    const payment = await Payment.create({
      booking: booking._id,
      property: booking.property,
      tenant: tenantId,
      landlord: booking.landlord,
      type: "rent",
      amount: data.amount + lateFee,
      currency: "USD",
      status: "pending",
      method: data.method || "card",
      rentMonth: data.rentMonth,
      dueDate,
      lateFee,
      isLate,
      notes: data.notes,
    });

    return this.populatePayment((payment._id as any).toString());
  }


  async createPaymentIntent(
    paymentId: string,
    tenantId: string,
    returnUrl: string,
  ): Promise<any> {
    const payment = await Payment.findById(paymentId);

    if (!payment) {
      throw new AppError("Payment not found", 404);
    }


    if (payment.tenant.toString() !== tenantId) {
      throw new AppError("You are not authorized to make this payment", 403);
    }

    if (payment.status !== "pending") {
      throw new AppError("Payment is not in pending status", 400);
    }


    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: payment.currency.toLowerCase(),
            product_data: {
              name: `Rent Payment - ${new Date(payment.rentMonth!).toLocaleDateString("en-US", { month: "long", year: "numeric" })}`,
              description: payment.isLate
                ? `Rent amount: $${payment.amount - (payment.lateFee || 0)} + Late fee: $${payment.lateFee}`
                : "Monthly rent payment",
            },
            unit_amount: bdtToStripeCents(payment.amount),
          },
          quantity: 1,
        },
      ],
      success_url: `${returnUrl}?success=true&payment_id=${payment._id as any}`,
      cancel_url: `${returnUrl}?cancelled=true&payment_id=${payment._id as any}`,
      metadata: {
        paymentId: (payment._id as any).toString(),
        type: "rent",
      },
    });


    payment.stripeSessionId = session.id;
    payment.status = "processing";
    await payment.save();

    return {
      sessionId: session.id,
      sessionUrl: session.url,
      payment: await this.populatePayment((payment._id as any).toString()),
    };
  }

  async createOfferPaymentSession(
    inquiryId: string,
    buyerId: string,
    returnUrl: string
  ): Promise<any> {
    const inquiry = await Inquiry.findById(inquiryId).populate('property');

    if (!inquiry) {
      throw new AppError("Inquiry not found", 404);
    }

    if (inquiry.buyer.toString() !== buyerId) {
      throw new AppError("You are not authorized to make this payment", 403);
    }

    if (inquiry.status !== 'accepted') {
      throw new AppError("Offer must be accepted before payment", 400);
    }

    if (inquiry.type !== 'offer') {
      throw new AppError("Only offers can be paid for", 400);
    }

    // Check if payment already exists
    const existingPayment = await Payment.findOne({
      inquiry: inquiry._id,
      status: { $in: ['processing', 'paid'] }
    });

    if (existingPayment && existingPayment.status === 'paid') {
      throw new AppError("Payment already completed for this offer", 400);
    }

    const amount = inquiry.offeredPrice!;
    const currency = (inquiry.property as any).currency || 'USD';

    let payment;
    if (existingPayment) {
      payment = existingPayment;
    } else {
      payment = await Payment.create({
        inquiry: inquiry._id,
        property: inquiry.property,
        tenant: buyerId, // buyer acts as tenant in payment model for now
        landlord: inquiry.seller,
        type: 'sale',
        amount: amount,
        currency: currency,
        status: 'pending',
        method: 'card',
        notes: `Payment for property offer: ${(inquiry.property as any).title}`
      });
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: currency.toLowerCase(),
            product_data: {
              name: `Property Purchase - ${(inquiry.property as any).title}`,
              description: `Full payment for property purchase`,
            },
            unit_amount: bdtToStripeCents(amount), // Assuming bdtToStripeCents handles generic cents conversion
          },
          quantity: 1,
        },
      ],
      success_url: `${returnUrl}?success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${returnUrl}?cancelled=true`,
      metadata: {
        paymentId: (payment._id as any).toString(),
        inquiryId: inquiryId,
        type: "sale",
      },
    });

    payment.stripeSessionId = session.id;
    payment.status = "processing";
    await payment.save();

    return {
      sessionId: session.id,
      sessionUrl: session.url,
      payment: await this.populatePayment((payment._id as any).toString()),
    };
  }

  async handleSalePaymentSuccess(stripeSessionId: string) {
    const payment = await Payment.findOne({ stripeSessionId });

    if (!payment) {
      console.log(`Payment not found for session: ${stripeSessionId}`);
      return null;
    }

    const session = await stripe.checkout.sessions.retrieve(stripeSessionId);

    payment.status = "paid";
    payment.paidAt = new Date();
    payment.stripePaymentIntentId = session.payment_intent as string;

    if (session.payment_intent) {
      const paymentIntent = await stripe.paymentIntents.retrieve(session.payment_intent as string);
      if (paymentIntent.latest_charge) {
        const charge = await stripe.charges.retrieve(paymentIntent.latest_charge as string);
        payment.receiptUrl = charge.receipt_url || undefined;
        payment.stripeChargeId = charge.id;
      }
    }

    await payment.save();

    // Update Inquiry Status
    if (payment.inquiry) {
      await Inquiry.findByIdAndUpdate(payment.inquiry, { status: 'sold' as any }); // 'sold' status might need to be added to enum or mapped
    }

    // Update Property Status
    if (payment.property) {
      const property = await Property.findById(payment.property);
      if (property) {
        property.status = "Sold";
        (property as any).isAvailable = false;
        await property.save();

        // Add to owner's purchased properties
        await User.findByIdAndUpdate(payment.tenant, {
          $addToSet: { purchasedProperties: property._id }
        });
      }
    }

    // Notify Buyer
    await notificationService.createNotification({
      userId: payment.tenant.toString(),
      type: "payment",
      title: "Payment Successful! 🎉",
      message: `Your payment of ${payment.currency} ${payment.amount} was successful. You now own the property!`,
      data: { paymentId: payment._id.toString() }
    });

    // Notify Seller
    await notificationService.createNotification({
      userId: payment.landlord.toString(),
      type: "payment",
      title: "Property Sold! 💰",
      message: `You received a payment of ${payment.currency} ${payment.amount} for your property.`,
      data: { paymentId: payment._id.toString() }
    });

    return payment;
  }


  async handlePaymentSuccess(stripeSessionId: string) {
    const payment = await Payment.findOne({ stripeSessionId });

    if (!payment) {
      console.log(`Payment not found for session: ${stripeSessionId}`);
      return null;
    }


    const session = await stripe.checkout.sessions.retrieve(stripeSessionId);

    payment.status = "paid";
    payment.paidAt = new Date();
    payment.stripePaymentIntentId = session.payment_intent as string;


    if (session.payment_intent) {
      const paymentIntent = await stripe.paymentIntents.retrieve(
        session.payment_intent as string,
      );
      if (paymentIntent.latest_charge) {
        const charge = await stripe.charges.retrieve(
          paymentIntent.latest_charge as string,
        );
        payment.receiptUrl = charge.receipt_url || undefined;
        payment.stripeChargeId = charge.id;
      }
    }

    await payment.save();


    if (payment.property) {
      const property = await Property.findById(payment.property);
      if (property) {

        const newStatus = property.listingType === "rent" ? "Rented" : "Sold";
        property.status = newStatus;
        if ((property as any).isAvailable !== undefined) {
          (property as any).isAvailable = false;
        }
        await property.save();


        const tenant = await User.findByIdAndUpdate(
          payment.tenant,
          {
            $addToSet: { purchasedProperties: payment.property },
          },
          { new: true },
        );


        if (tenant && tenant.email) {
          try {
            await emailService.sendEmail({
              to: tenant.email,
              subject: "Payment Confirmed! 🏠",
              html: getPaymentReceiptTemplate({
                propertyName: property.title,
                amount: payment.amount,
                transactionId: payment.transactionId || "N/A",
                date: new Date().toLocaleDateString(),
              }),
            });
          } catch (emailError) {
            console.error(
              "Failed to send payment confirmation email:",
              emailError,
            );
          }
        }
      }
    }


    const { sendNotificationToUser } = await import("../../socket");


    await sendNotificationToUser(payment.tenant.toString(), {
      type: "payment",
      title: "Payment Successful",
      message: `Your payment of $${payment.amount} for rent was successful.`,
      data: {
        paymentId: payment._id,
        rentMonth: payment.rentMonth
      }
    });


    await notificationService.createNotification({
      userId: payment.tenant.toString(),
      type: "payment",
      title: "Payment Successful ✅",
      message: `Your payment of $${payment.amount} for rent was successful.`,
      data: { paymentId: payment._id.toString() }
    });


    await sendNotificationToUser(payment.landlord.toString(), {
      type: "payment",
      title: "Rent Payment Received",
      message: `You received a rent payment of $${payment.amount}.`,
      data: {
        paymentId: payment._id,
        tenantId: payment.tenant,
        rentMonth: payment.rentMonth
      }
    });


    await notificationService.createNotification({
      userId: payment.landlord.toString(),
      type: "payment",
      title: "Payment Received 💰",
      message: `You received a rent payment of $${payment.amount}.`,
      data: { paymentId: payment._id.toString() }
    });


    try {
      const tenant = await User.findById(payment.tenant).select("email name");
      if (tenant) {
        await emailService.sendEmail({
          to: tenant.email,
          subject: "Payment Receipt - HomeConnect",
          html: getPaymentReceiptTemplate({
            propertyName: (payment.property as any).title || "Your Rental Property",
            amount: payment.amount,
            transactionId: payment.stripePaymentIntentId || payment._id.toString(),
            date: new Date().toLocaleDateString(),
          }),
        });
      }
    } catch (emailError) {
      console.error("Failed to send payment receipt email:", emailError);
    }

    return payment;
  }


  async getPaymentHistory(
    userId: string,
    role: "tenant" | "landlord",
    filters: IPaymentFilters,
  ): Promise<any> {
    const { type, status, startDate, endDate, page = 1, limit = 10 } = filters;
    const skip = (page - 1) * limit;


    const query: Record<string, unknown> = {};


    const isTenant = role === "tenant" || (role as any) === "Guest";

    if (isTenant) {
      query.tenant = new Types.ObjectId(userId);
    } else {
      query.landlord = new Types.ObjectId(userId);
    }

    if (type) query.type = type;
    if (status) query.status = status;
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) (query.createdAt as Record<string, Date>).$gte = startDate;
      if (endDate) (query.createdAt as Record<string, Date>).$lte = endDate;
    }

    const [payments, total] = await Promise.all([
      Payment.find(query)
        .populate("booking", "checkIn checkOut")
        .populate("property", "title address images")
        .populate("tenant", "name email avatar phoneNumber")
        .populate("landlord", "name email phoneNumber")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Payment.countDocuments(query),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      payments,
      pagination: {
        total,
        page,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    };
  }


  async getUpcomingPayments(
    tenantId: string,
    days: number = 30,
  ): Promise<IUpcomingPayment[]> {
    const now = new Date();
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + days);

    const payments = await Payment.find({
      tenant: new Types.ObjectId(tenantId),
      status: "pending",
      dueDate: { $lte: futureDate },
    })
      .populate("property", "title address")
      .populate("booking", "checkIn checkOut")
      .sort({ dueDate: 1 })
      .lean();

    return payments.map((payment: any) => {
      const dueDate = new Date(payment.dueDate!);
      const daysUntilDue = Math.ceil(
        (dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
      );

      return {
        id: payment._id.toString(),
        bookingId: payment.booking._id.toString(),
        property: {
          id: (payment.property as any)._id.toString(),
          title: (payment.property as any).title,
          address: (payment.property as any).address,
        },
        amount: payment.amount,
        dueDate: payment.dueDate!.toISOString(),
        rentMonth: payment.rentMonth!.toISOString(),
        daysUntilDue,
        isOverdue: daysUntilDue < 0,
      };
    });
  }


  async getLandlordEarnings(landlordId: string): Promise<ILandlordEarnings> {
    const landlordObjectId = new Types.ObjectId(landlordId);
    const now = new Date();
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);


    const [earningsData] = await Payment.aggregate([
      { $match: { landlord: landlordObjectId, status: "paid" } },
      {
        $group: {
          _id: null,
          totalEarnings: { $sum: "$amount" },
          rentTotal: {
            $sum: { $cond: [{ $eq: ["$type", "rent"] }, "$amount", 0] },
          },
          depositTotal: {
            $sum: {
              $cond: [{ $eq: ["$type", "security_deposit"] }, "$amount", 0],
            },
          },
          lateFeeTotal: { $sum: "$lateFee" },
        },
      },
    ]);


    const pendingPayments = await Payment.aggregate([
      { $match: { landlord: landlordObjectId, status: "pending" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);


    const thisMonthEarnings = await Payment.aggregate([
      {
        $match: {
          landlord: landlordObjectId,
          status: "paid",
          paidAt: { $gte: thisMonthStart },
        },
      },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);


    const lastMonthEarnings = await Payment.aggregate([
      {
        $match: {
          landlord: landlordObjectId,
          status: "paid",
          paidAt: { $gte: lastMonthStart, $lte: lastMonthEnd },
        },
      },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);


    const recentPayments = await Payment.find({
      landlord: landlordObjectId,
      status: "paid",
    })
      .populate("property", "title address")
      .populate("tenant", "name email avatar phoneNumber")
      .sort({ paidAt: -1 })
      .limit(5)
      .lean();

    return {
      totalEarnings: earningsData?.totalEarnings || 0,
      pendingPayments: pendingPayments[0]?.total || 0,
      thisMonthEarnings: thisMonthEarnings[0]?.total || 0,
      lastMonthEarnings: lastMonthEarnings[0]?.total || 0,
      breakdown: {
        rent: earningsData?.rentTotal || 0,
        securityDeposits: earningsData?.depositTotal || 0,
        lateFees: earningsData?.lateFeeTotal || 0,
      },
      recentPayments: recentPayments as any,
    };
  }


  async getPaymentSummary(
    userId: string,
    role: "tenant" | "landlord",
  ): Promise<IPaymentSummary> {
    const userField = role === "tenant" ? "tenant" : "landlord";
    const userObjectId = new Types.ObjectId(userId);
    const now = new Date();

    const [summaryData] = await Payment.aggregate([
      { $match: { [userField]: userObjectId } },
      {
        $group: {
          _id: null,
          totalPaid: {
            $sum: { $cond: [{ $eq: ["$status", "paid"] }, "$amount", 0] },
          },
          totalPending: {
            $sum: { $cond: [{ $eq: ["$status", "pending"] }, "$amount", 0] },
          },
          paymentCount: { $sum: 1 },
          onTimeCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$status", "paid"] },
                    { $eq: ["$isLate", false] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          lateCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$status", "paid"] },
                    { $eq: ["$isLate", true] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ]);


    const overdueData = await Payment.aggregate([
      {
        $match: {
          [userField]: userObjectId,
          status: "pending",
          dueDate: { $lt: now },
        },
      },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);

    return {
      totalPaid: summaryData?.totalPaid || 0,
      totalPending: summaryData?.totalPending || 0,
      totalOverdue: overdueData[0]?.total || 0,
      paymentCount: summaryData?.paymentCount || 0,
      onTimePayments: summaryData?.onTimeCount || 0,
      latePayments: summaryData?.lateCount || 0,
    };
  }


  async getPaymentById(paymentId: string, userId: string) {
    const payment = await this.populatePayment(paymentId);

    if (!payment) {
      throw new AppError("Payment not found", 404);
    }


    if (
      payment.tenant._id.toString() !== userId &&
      payment.landlord._id.toString() !== userId
    ) {
      throw new AppError("You are not authorized to view this payment", 403);
    }

    return payment;
  }


  async cancelPayment(paymentId: string, userId: string, reason?: string) {
    const payment = await Payment.findById(paymentId);

    if (!payment) {
      throw new AppError("Payment not found", 404);
    }


    if (payment.tenant.toString() !== userId) {
      throw new AppError("You are not authorized to cancel this payment", 403);
    }

    if (payment.status !== "pending") {
      throw new AppError("Only pending payments can be cancelled", 400);
    }

    payment.status = "cancelled";
    payment.notes = reason || payment.notes;
    await payment.save();

    return this.populatePayment(paymentId);
  }


  async generateMonthlyRentPayments(): Promise<any> {
    const now = new Date();
    const currentMonth = new Date(now.getFullYear(), now.getMonth(), 1);


    const activeBookings = await Booking.find({
      status: "confirmed",
      paymentStatus: "paid",
      checkOut: { $gt: now },
    }).populate("property", "pricePerMonth");

    const results = {
      generated: 0,
      skipped: 0,
      errors: [] as string[],
    };

    for (const booking of activeBookings) {
      try {

        const existingPayment = await Payment.findOne({
          booking: booking._id,
          type: "rent",
          rentMonth: currentMonth,
        });

        if (existingPayment) {
          results.skipped++;
          continue;
        }


        await Payment.create({
          booking: booking._id,
          property: booking.property,
          tenant: booking.tenant,
          landlord: booking.landlord,
          type: "rent",
          amount: (booking.property as any).pricePerMonth,
          currency: "USD",
          status: "pending",
          method: "card",
          rentMonth: currentMonth,
          dueDate: new Date(now.getFullYear(), now.getMonth(), 5),
        });

        results.generated++;
      } catch (error) {
        results.errors.push(
          `Booking ${booking._id}: ${(error as Error).message}`,
        );
      }
    }

    return results;
  }


  async getMonthlySummary(
    userId: string,
    role: "tenant" | "landlord",
    months: number = 12,
    startDate?: Date,
    endDate?: Date,
  ): Promise<any[]> {
    const userField = role === "tenant" ? "tenant" : "landlord";
    const userObjectId = new Types.ObjectId(userId);


    const now = new Date();
    let queryStartDate: Date;
    let queryEndDate: Date = endDate || now;

    if (startDate) {
      queryStartDate = new Date(startDate);
      queryStartDate.setHours(0, 0, 0, 0);
    } else {
      queryStartDate = new Date(now.getFullYear(), now.getMonth() - months + 1, 1);
      queryStartDate.setHours(0, 0, 0, 0);
    }

    if (queryEndDate) {
      queryEndDate = new Date(queryEndDate);
      queryEndDate.setHours(23, 59, 59, 999);
    }


    const rentMonthFilter: Record<string, unknown> = { $gte: queryStartDate };
    if (queryEndDate) {
      rentMonthFilter.$lte = queryEndDate;
    }

    const monthlyData = await Payment.aggregate([
      {
        $match: {
          [userField]: userObjectId,
          type: "rent",
          rentMonth: rentMonthFilter,
        },
      },
      {
        $addFields: {
          isOverdue: {
            $and: [
              { $eq: ["$status", "pending"] },
              { $lt: ["$dueDate", now] },
            ],
          },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: "$rentMonth" },
            month: { $month: "$rentMonth" },
          },
          totalPaid: {
            $sum: {
              $cond: [{ $eq: ["$status", "paid"] }, "$amount", 0],
            },
          },
          totalDue: {
            $sum: {
              $cond: [
                {
                  $in: [
                    "$status",
                    ["pending", "processing", "paid"],
                  ],
                },
                "$amount",
                0,
              ],
            },
          },
          totalLateFees: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$status", "paid"] },
                    { $eq: ["$isLate", true] },
                  ],
                },
                { $ifNull: ["$lateFee", 0] },
                0,
              ],
            },
          },
          paidCount: {
            $sum: { $cond: [{ $eq: ["$status", "paid"] }, 1, 0] },
          },
          pendingCount: {
            $sum: {
              $cond: [
                { $in: ["$status", ["pending", "processing"]] },
                1,
                0,
              ],
            },
          },
          overdueCount: {
            $sum: {
              $cond: ["$isOverdue", 1, 0],
            },
          },
        },
      },
      {
        $sort: { "_id.year": 1, "_id.month": 1 },
      },
    ]);


    const formattedData = monthlyData.map((item) => {
      const year = item._id.year;
      const month = item._id.month;
      const date = new Date(year, month - 1, 1);

      return {
        month: `${year}-${String(month).padStart(2, "0")}`,
        monthLabel: date.toLocaleDateString("en-US", {
          month: "long",
          year: "numeric",
        }),
        totalPaid: item.totalPaid || 0,
        totalDue: item.totalDue || 0,
        totalLateFees: item.totalLateFees || 0,
        paidCount: item.paidCount || 0,
        pendingCount: item.pendingCount || 0,
        overdueCount: item.overdueCount || 0,
      };
    });


    const result: any[] = [];
    const monthNames = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];


    const currentDate = new Date(queryStartDate);
    const endDateForLoop = queryEndDate || now;

    while (currentDate <= endDateForLoop) {
      const monthKey = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}`;

      const existingData = formattedData.find((d) => d.month === monthKey);

      if (existingData) {
        result.push(existingData);
      } else {
        result.push({
          month: monthKey,
          monthLabel: `${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`,
          totalPaid: 0,
          totalDue: 0,
          totalLateFees: 0,
          paidCount: 0,
          pendingCount: 0,
          overdueCount: 0,
        });
      }


      currentDate.setMonth(currentDate.getMonth() + 1);
    }

    return result;
  }


  private async populatePayment(paymentId: string): Promise<any> {
    return Payment.findById(paymentId)
      .populate("booking", "checkIn checkOut totalAmount")
      .populate("property", "title address images")
      .populate("tenant", "name email avatar phone")
      .populate("landlord", "name email avatar phone")
      .lean();
  }
}

export const paymentService = new PaymentService();

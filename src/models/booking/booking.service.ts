
import { Document, Types } from "mongoose";
import Stripe from "stripe";
import { AppError } from "../../shared/utils/AppError";
import { bdtToStripeCents, convertBDTToUSD } from "../../shared/utils/currency";
import { InteractionNotificationService } from "../notification/interactionNotification.service";
import { escrowService } from "../payment/escrow.service";
import { Payment } from "../payment/payment.model";
import {
  IProperty,
  IRentalSpecific,
} from "../property/property.interface";
import { Property } from "../property/property.model";
import { User } from "../user/user.models";
import { IBooking, ICreateBookingRequest } from "./booking.interface";
import { Booking } from "./booking.model";

type PropertyDocument = Document<unknown, {}, IProperty> &
  IProperty & { _id: Types.ObjectId };

const isRentalProperty = (
  property: PropertyDocument,
): property is PropertyDocument &
IRentalSpecific & { listingType: "rent" } =>
  property.listingType === "rent";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2025-09-30.clover",
});

export class BookingService {
  async createBooking(
    userId: string,
    bookingData: ICreateBookingRequest,
  ): Promise<IBooking> {
    const property = (await Property.findById(
      bookingData.propertyId,
    )) as PropertyDocument | null;
    if (!property) {
      throw new AppError("Property not found", 404);
    }

    if (!isRentalProperty(property)) {
      throw new AppError("Only rental properties can be booked", 400);
    }

    const rentalProperty = property;

    if (typeof rentalProperty.pricePerMonth !== "number") {
      throw new AppError("Property rent price is not configured", 400);
    }

    if (rentalProperty.status !== "Available") {
      throw new AppError("Property is not available for booking", 400);
    }

    // Check for existing pending/approved booking by this user for this property
    const existingBooking = await Booking.findOne({
      property: rentalProperty._id,
      tenant: userId,
      status: { $in: ["pending", "approved", "confirmed"] }
    });

    if (existingBooking) {
      throw new AppError("You already have an active application or booking for this property", 400);
    }


    if (!bookingData.leaseDurationInMonths) {
      throw new AppError(
        "Lease duration in months is required for rental bookings",
        400,
      );
    }

    if (
      bookingData.leaseDurationInMonths < 1 ||
      bookingData.leaseDurationInMonths > 120
    ) {
      throw new AppError(
        "Lease duration must be between 1 and 120 months",
        400,
      );
    }


    const checkIn = new Date(bookingData.checkIn);
    const checkOut = new Date(bookingData.checkOut);
    const totalDays = Math.ceil(
      (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24),
    );

    const minimumStay = rentalProperty.minimumStay ?? 1;

    if (totalDays < minimumStay) {
      throw new AppError(
        `Minimum stay is ${minimumStay} days`,
        400,
      );
    }

    const totalAmount = rentalProperty.pricePerMonth * totalDays;
    const securityDeposit =
      rentalProperty.securityDeposit ??
      rentalProperty.pricePerMonth ??
      totalAmount;


    const leaseDurationInMonths = bookingData.leaseDurationInMonths!;

    const booking = await Booking.create({
      property: rentalProperty._id,
      tenant: userId,
      landlord: rentalProperty.ownerId,
      checkIn,
      checkOut,
      totalDays,
      totalAmount,
      securityDeposit,
      specialRequests: bookingData.specialRequests,
      leaseDurationInMonths,
      leaseDocumentURL: bookingData.leaseDocumentURL,
      documents: bookingData.documents || [],
      status: "pending",
      paymentStatus: "pending",
      isRecurringPayment: bookingData.setupRecurringPayment || false,
      tour: bookingData.tourId ? new Types.ObjectId(bookingData.tourId) : undefined,
    });

    // If this booking was created from a tour, update the tour status
    if (bookingData.tourId) {
      try {
        const { Tour } = await import("../tour/tour.model");
        await Tour.findByIdAndUpdate(bookingData.tourId, {
          status: "completed",
          landlordNotes: "Application submitted after visit."
        });
      } catch (tourErr) {
        console.error("Failed to update tour status after booking:", tourErr);
      }
    }

    // Notify Landlord (Optional - shouldn't block booking)
    try {
      await InteractionNotificationService.notifyLandlordOfRequest({
        tenantId: userId,
        landlordId: rentalProperty.ownerId.toString(),
        propertyId: rentalProperty._id.toString(),
        type: 'booking',
        details: {
          startDate: checkIn.toLocaleDateString(),
          endDate: checkOut.toLocaleDateString(),
          totalAmount,
          currency: (rentalProperty as any).currency || "৳"
        }
      });
    } catch (notifError) {
      console.error("Booking notification failed:", notifError);
    }

    return booking;
  }

  async approveBooking(bookingId: string, userId: string): Promise<IBooking> {
    if (!bookingId || bookingId === "undefined" || !Types.ObjectId.isValid(bookingId)) {
      throw new AppError("Invalid booking ID provided", 400);
    }
    const booking = await Booking.findById(bookingId);

    if (!booking) {
      throw new AppError("Booking not found", 404);
    }

    // Allow the assigned landlord OR an admin to approve
    const user = await User.findById(userId);
    const isAdmin = user?.role === 'admin';
    const isLandlord = booking.landlord.toString() === userId;

    if (!isAdmin && !isLandlord) {
      throw new AppError("You do not have permission to approve this booking", 403);
    }

    if (booking.status !== "pending") {
      throw new AppError(`Booking cannot be approved as it is currently ${booking.status}`, 400);
    }

    booking.status = "approved";
    await booking.save();

    // Notify Tenant (Optional)
    try {
      await InteractionNotificationService.notifyTenantOfAction({
        tenantId: booking.tenant.toString(),
        landlordId: userId, // Current action taker
        propertyId: booking.property.toString(),
        type: 'booking_approved',
        details: {}
      });
    } catch (notifError) {
      console.error("Booking approval notification failed:", notifError);
    }

    // Auto-save verified documents to tenant profile
    try {
      if (booking.documents && booking.documents.length > 0) {
        const tenantAccount = await User.findById(booking.tenant);
        if (tenantAccount) {
          if (!tenantAccount.documents) tenantAccount.documents = [];

          booking.documents.forEach((doc) => {
            const exists = tenantAccount.documents.some((d) => d.url === doc.url);
            if (!exists) {
              tenantAccount.documents.push({
                name: doc.name,
                type: doc.type,
                url: doc.url,
                verifiedAt: new Date(),
              });
            }
          });

          await tenantAccount.save();
        }
      }
    } catch (err) {
      console.error("Failed to auto-save verified documents to tenant:", err);
    }

    return (await booking.save())
      .populate([
        { path: "property" },
        { path: "tenant", select: "name email phoneNumber avatar" },
        { path: "landlord", select: "name email phoneNumber avatar" },
      ]);
  }

  async rejectBooking(bookingId: string, userId: string, reason: string): Promise<IBooking> {
    if (!bookingId || bookingId === "undefined" || !Types.ObjectId.isValid(bookingId)) {
      throw new AppError("Invalid booking ID provided", 400);
    }
    const booking = await Booking.findById(bookingId);

    if (!booking) {
      throw new AppError("Booking not found", 404);
    }

    const user = await User.findById(userId);
    const isAdmin = user?.role === 'admin';
    const isLandlord = booking.landlord.toString() === userId;

    if (!isAdmin && !isLandlord) {
      throw new AppError("You do not have permission to reject this booking", 403);
    }

    if (booking.status !== "pending") {
      throw new AppError(`Booking cannot be rejected as it is currently ${booking.status}`, 400);
    }

    booking.status = "cancelled";
    booking.cancellationReason = reason;
    await booking.save();

    return booking;
  }

  async createPaymentSession(
    bookingId: string,
    returnUrl: string,
  ): Promise<{ sessionId: string; url: string }> {
    const booking = await Booking.findById(bookingId)
      .populate("property")
      .populate("tenant");

    if (!booking) {
      throw new AppError("Booking not found", 404);
    }

    if (booking.status !== "approved") {
      throw new AppError("Booking must be approved by landlord before payment", 400);
    }

    const tenant = booking.tenant as any;
    let stripeCustomerId = booking.stripeCustomerId;


    if (!stripeCustomerId) {
      const existingCustomers = await stripe.customers.list({
        email: tenant.email,
        limit: 1,
      });

      if (existingCustomers.data.length > 0) {
        stripeCustomerId = existingCustomers.data[0].id;
      } else {
        const newCustomer = await stripe.customers.create({
          email: tenant.email,
          name: tenant.name,
          metadata: { userId: tenant._id.toString() },
        });
        stripeCustomerId = newCustomer.id;
      }

      booking.stripeCustomerId = stripeCustomerId;
      await booking.save();
    }

    // Commission Calculation (2%)
    const commissionRate = 0.02;
    const commissionAmountBDT = booking.totalAmount * commissionRate;
    const commissionInCents = bdtToStripeCents(commissionAmountBDT);
    const rentInCents = bdtToStripeCents(booking.totalAmount);
    const depositInCents = bdtToStripeCents(booking.securityDeposit);

    // Create Payment Record for Admin Visibility
    const totalAmountUSD = convertBDTToUSD(booking.totalAmount + booking.securityDeposit + commissionAmountBDT);
    const commissionUSD = convertBDTToUSD(commissionAmountBDT);

    // Safety check for relations
    if (!booking.property || !booking.tenant || !booking.landlord) {
      throw new AppError("Booking missing required relations (property, tenant, or landlord)", 400);
    }

    let payment;
    try {
      payment = await Payment.create({
        booking: booking._id,
        property: (booking.property as any)._id || booking.property,
        tenant: (booking.tenant as any)._id || booking.tenant,
        landlord: (booking.landlord as any)._id || booking.landlord,
        type: "booking",
        amount: totalAmountUSD,
        currency: "USD",
        status: "pending",
        method: "card",
        marketplaceCommission: commissionUSD,
        commissionPercentage: 2,
        netToLandlord: convertBDTToUSD(booking.totalAmount + booking.securityDeposit),
        rentMonth: new Date(booking.checkIn),
        notes: "Initial booking payment including rent, security deposit, and platform fee",
      });
      console.log(`[BOOKING] Created pending payment ${payment._id} for booking ${bookingId}`);
    } catch (paymentError) {
      console.error("[BOOKING] Failed to create pending payment record:", paymentError);
      throw new AppError(`Failed to initialize payment record: ${(paymentError as Error).message}`, 500);
    }

    const sessionConfig: Stripe.Checkout.SessionCreateParams = {
      customer: stripeCustomerId,
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `Booking for ${(booking.property as any).title}`,
              description: `Stay from ${booking.checkIn.toDateString()} to ${booking.checkOut.toDateString()}`,
            },
            unit_amount: rentInCents,
          },
          quantity: 1,
        },
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: "Security Deposit",
              description: "Refundable security deposit",
            },
            unit_amount: depositInCents,
          },
          quantity: 1,
        },
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: "HomeConnect Service Fee",
              description: "2% Platform Fee",
            },
            unit_amount: commissionInCents,
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      success_url: `${returnUrl}?success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${returnUrl}?canceled=true`,
      metadata: {
        bookingId: bookingId.toString(),
        paymentId: (payment._id as any).toString(),
        type: "booking",
      },
    };


    if (booking.isRecurringPayment) {
      sessionConfig.payment_intent_data = {
        setup_future_usage: "off_session",
      };
    }

    try {
      const session = await stripe.checkout.sessions.create(sessionConfig);

      // Update payment with session ID
      booking.stripeSessionId = session.id;
      await booking.save();

      // Link payment to session
      payment.stripeSessionId = session.id;
      await payment.save();

      return {
        sessionId: session.id,
        url: session.url!,
      };
    } catch (stripeError) {
      console.error("[BOOKING] Failed to create Stripe session:", stripeError);
      // Clean up the pending payment if stripe fails
      if (payment) {
        await Payment.findByIdAndDelete(payment._id);
      }
      throw new AppError(`Failed to create payment session: ${(stripeError as Error).message}`, 500);
    }
  }

  async handlePaymentSuccess(sessionId: string): Promise<IBooking> {
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    const booking = await Booking.findById(session.metadata?.bookingId);
    if (!booking) {
      throw new AppError("Booking not found", 404);
    }


    booking.status = "confirmed";
    booking.paymentStatus = "paid";
    booking.paymentIntentId = session.payment_intent as string;


    if (booking.isRecurringPayment && session.payment_intent) {
      try {
        const paymentIntent = await stripe.paymentIntents.retrieve(
          session.payment_intent as string
        );

        if (paymentIntent.payment_method && booking.stripeCustomerId) {


          const price = await stripe.prices.create({
            unit_amount: Math.round(booking.totalAmount * 100),
            currency: 'usd',
            recurring: { interval: 'month' },
            product_data: {
              name: `Monthly Rent - ${(booking as any).property?.title || 'Property'}`,
            },
          });

          const subscription = await stripe.subscriptions.create({
            customer: booking.stripeCustomerId,
            items: [{ price: price.id }],
            default_payment_method: paymentIntent.payment_method as string,
            metadata: {
              bookingId: booking._id.toString(),
              type: "rent_subscription",
            },
          });

          booking.stripeSubscriptionId = subscription.id;
          console.log(`[BOOKING] Subscription created: ${subscription.id}`);
        }
      } catch (subError) {
        console.error(`[BOOKING] Failed to create subscription:`, subError);


      }
    }

    await booking.save();


    await Property.findByIdAndUpdate(booking.property, {
      status: "Rented",
    });


    try {




      const { tourService } = await import("../tour/tour.service");
      await tourService.cancelPendingToursForProperty(booking.property.toString());
      console.log(`[BOOKING] Auto-cancelled pending tours for property ${booking.property}`);
    } catch (error) {
      console.error("[BOOKING] Failed to auto-cancel pending tours:", error);

    }


    const property = await Property.findById(booking.property);

    // Find existing pending payment (created in createPaymentSession) or create new one
    let payment = await Payment.findOne({ stripeSessionId: sessionId });

    if (payment) {
      payment.status = "paid";
      payment.paidAt = new Date();
      payment.stripePaymentIntentId = session.payment_intent as string;
      payment.escrowStatus = "held";
      await payment.save();
    } else {
      // Fallback: Create if not found (unexpected but safe)
      // Logic from pre-existing code, adapted to use USD
      console.warn(`[BOOKING] Payment record not found for session ${sessionId}, creating new one.`);

      // Calculate amounts again for fallback
      const commissionRate = 0.02;
      const commissionAmountBDT = booking.totalAmount * commissionRate;
      const totalAmountUSD = convertBDTToUSD(booking.totalAmount + booking.securityDeposit + commissionAmountBDT);
      const commissionUSD = convertBDTToUSD(commissionAmountBDT);

      payment = await Payment.create({
        booking: booking._id,
        property: booking.property,
        tenant: booking.tenant,
        landlord: booking.landlord,
        type: "booking",
        amount: totalAmountUSD,
        currency: "USD",
        status: "paid",
        method: "card",
        paidAt: new Date(),
        marketplaceCommission: commissionUSD,
        commissionPercentage: 2,
        netToLandlord: convertBDTToUSD(booking.totalAmount + booking.securityDeposit),
        stripeSessionId: sessionId,
        stripePaymentIntentId: session.payment_intent as string,
        escrowStatus: "held",
        rentMonth: new Date(booking.checkIn),
        notes: "Booking payment (fallback creation)",
      });
    }

























    try {
      await escrowService.initializeEscrowHold((payment._id as any).toString());
      console.log(
        `[BOOKING] Escrow hold initialized for booking ${booking._id}`,
      );
    } catch (escrowError) {
      console.error("[BOOKING] Failed to initialize escrow:", escrowError);

    }

    return booking;
  }

  async getUserBookings(
    userId: string,
    userType: "tenant" | "landlord",
  ): Promise<IBooking[]> {
    const query =
      userType === "tenant" ? { tenant: userId } : { landlord: userId };

    return Booking.find(query)
      .populate("property")
      .populate("tour")
      .populate("tenant", "name email phoneNumber avatar")
      .populate("landlord", "name email phoneNumber avatar")
      .sort({ createdAt: -1 });
  }

  async cancelBooking(
    bookingId: string,
    userId: string,
    reason: string,
  ): Promise<IBooking> {
    const booking = await Booking.findOne({
      _id: bookingId,
      $or: [{ tenant: userId }, { landlord: userId }],
    });

    if (!booking) {
      throw new AppError("Booking not found or access denied", 404);
    }

    if (booking.status === "cancelled") {
      throw new AppError("Booking is already cancelled", 400);
    }

    booking.status = "cancelled";
    booking.cancellationReason = reason;
    await booking.save();


    const property = await Property.findByIdAndUpdate(booking.property, {
      status: "Available",
    });


    const isTenant = userId === booking.tenant.toString();
    const recipientId = isTenant ? booking.landlord : booking.tenant;
    const recipientRole = isTenant ? "Landlord" : "Tenant";












    return booking;
  }
}

export const bookingService = new BookingService();



import Stripe from "stripe";
import { AppError } from "../../shared/utils/AppError";
import { bdtToStripeCents } from "../../shared/utils/currency";
import { Booking } from "../booking/booking.model";
import { User } from "../user/user.models";
import {
  ICreateSubscriptionResponse
} from "./subscription.interface";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2023-10-16" as any,
});

class SubscriptionService {

  private async createStripeCustomer(
    tenant: any,
    userId: string,
    bookingId: string
  ): Promise<string> {
    try {
      const customer = await stripe.customers.create({
        email: tenant.email || undefined,
        name: tenant.name || undefined,
        metadata: {
          userId: userId,
          bookingId: bookingId,
        },
      });
      return customer.id;
    } catch (error: any) {

      if (error.code === "resource_already_exists") {

        if (tenant.email) {
          const existingCustomers = await stripe.customers.list({
            email: tenant.email,
            limit: 1,
          });
          if (existingCustomers.data.length > 0) {
            return existingCustomers.data[0].id;
          }
        }
      }
      throw new AppError(
        `Failed to create Stripe customer: ${error.message}`,
        500
      );
    }
  }


  async createRecurringSubscription(
    bookingId: string,
    userId: string
  ): Promise<ICreateSubscriptionResponse> {

    const booking = await Booking.findById(bookingId)
      .populate("property", "title address pricePerMonth")
      .populate("tenant", "name email")
      .populate("landlord", "name email");

    if (!booking) {
      throw new AppError("Booking not found", 404);
    }


    if (booking.tenant.toString() !== userId) {
      throw new AppError(
        "You are not authorized to create a subscription for this booking",
        403
      );
    }


    if (booking.status !== "confirmed") {
      throw new AppError(
        "Subscription can only be created for confirmed bookings",
        400
      );
    }


    if (booking.isRecurringPayment && booking.stripeSubscriptionId) {
      throw new AppError(
        "A recurring subscription already exists for this booking",
        400
      );
    }

    const property = booking.property as any;
    const tenant = booking.tenant as any;


    let customerId: string;
    if (booking.stripeCustomerId) {
      customerId = booking.stripeCustomerId;
    } else {

      const user = await User.findById(userId);
      if (user && (user as any).stripeCustomerId) {
        customerId = (user as any).stripeCustomerId;

        try {
          await stripe.customers.retrieve(customerId);
        } catch (error: any) {

          if (error.code === "resource_missing") {
            customerId = await this.createStripeCustomer(tenant, userId, bookingId);
          } else {
            throw new AppError(
              `Failed to verify Stripe customer: ${error.message}`,
              500
            );
          }
        }
      } else {
        customerId = await this.createStripeCustomer(tenant, userId, bookingId);
      }
    }


    let productId: string;
    const productName = `Rent - ${property.title}`;
    const productDescription = `Monthly rent for ${property.address}`;

    try {

      const existingProducts = await stripe.products.search({
        query: `metadata['propertyId']:'${property._id}' AND metadata['type']:'rent'`,
      });

      if (existingProducts.data.length > 0) {
        productId = existingProducts.data[0].id;
      } else {

        try {
          const product = await stripe.products.create({
            name: productName,
            description: productDescription,
            metadata: {
              propertyId: property._id.toString(),
              bookingId: bookingId,
              type: "rent",
            },
          });
          productId = product.id;
        } catch (error: any) {

          if (error.code === "resource_already_exists") {

            const retryProducts = await stripe.products.search({
              query: `name:'${productName}'`,
            });
            if (retryProducts.data.length > 0) {
              productId = retryProducts.data[0].id;
            } else {
              throw new AppError(
                `Failed to create or find Stripe product: ${error.message}`,
                500
              );
            }
          } else {
            throw new AppError(
              `Failed to create Stripe product: ${error.message}`,
              500
            );
          }
        }
      }
    } catch (error: any) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError(
        `Failed to get or create Stripe product: ${error.message}`,
        500
      );
    }




    const monthlyRentAmount =
      property.pricePerMonth || booking.totalAmount / (booking.leaseDurationInMonths || 1);


    let priceId: string;
    try {
      const existingPrices = await stripe.prices.list({
        product: productId,
        active: true,
      });


      const matchingPrice = existingPrices.data.find(
        (price) =>
          price.unit_amount === bdtToStripeCents(monthlyRentAmount) &&
          price.currency === "usd" &&
          price.recurring?.interval === "month"
      );

      if (matchingPrice) {
        priceId = matchingPrice.id;
      } else {

        try {
          const price = await stripe.prices.create({
            product: productId,
            unit_amount: bdtToStripeCents(monthlyRentAmount),
            currency: "usd",
            recurring: {
              interval: "month",
              interval_count: 1,
            },
            metadata: {
              propertyId: property._id.toString(),
              bookingId: bookingId,
            },
          });
          priceId = price.id;
        } catch (error: any) {

          if (error.code === "resource_already_exists") {

            const retryPrices = await stripe.prices.list({
              product: productId,
              active: true,
            });
            const retryMatchingPrice = retryPrices.data.find(
              (price) =>
                price.unit_amount === bdtToStripeCents(monthlyRentAmount) &&
                price.currency === "usd" &&
                price.recurring?.interval === "month"
            );
            if (retryMatchingPrice) {
              priceId = retryMatchingPrice.id;
            } else {
              throw new AppError(
                `Failed to create or find Stripe price: ${error.message}`,
                500
              );
            }
          } else {
            throw new AppError(
              `Failed to create Stripe price: ${error.message}`,
              500
            );
          }
        }
      }
    } catch (error: any) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError(
        `Failed to get or create Stripe price: ${error.message}`,
        500
      );
    }


    const now = new Date();
    const checkIn = new Date(booking.checkIn);
    let nextBillingDate: Date;

    if (checkIn > now) {

      nextBillingDate = new Date(checkIn);
      nextBillingDate.setDate(1);
    } else {

      nextBillingDate = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    }


    let subscription: Stripe.Subscription;
    try {
      subscription = await stripe.subscriptions.create({
        customer: customerId,
        items: [
          {
            price: priceId,
          },
        ],
        metadata: {
          bookingId: bookingId,
          propertyId: property._id.toString(),
          tenantId: userId,
          landlordId: booking.landlord.toString(),
        },

        billing_cycle_anchor: Math.floor(nextBillingDate.getTime() / 1000),

        proration_behavior: "none",

        payment_behavior: "default_incomplete",

        collection_method: "charge_automatically",

        days_until_due: 5,
      });
    } catch (error: any) {
      throw new AppError(
        `Failed to create Stripe subscription: ${error.message}`,
        500
      );
    }


    try {
      booking.isRecurringPayment = true;
      booking.stripeSubscriptionId = subscription.id;
      booking.stripeCustomerId = customerId;
      booking.nextBillingDate = new Date((subscription as any).current_period_end * 1000);
      await booking.save();
    } catch (error: any) {

      try {
        await stripe.subscriptions.cancel(subscription.id);
      } catch (cancelError) {
        console.error(
          `[SUBSCRIPTION] Failed to cancel subscription ${subscription.id} after booking save failure:`,
          cancelError
        );
      }
      throw new AppError(
        `Failed to update booking with subscription details: ${error.message}`,
        500
      );
    }

    return {
      subscriptionId: subscription.id,
      customerId: customerId,
      nextBillingDate: booking.nextBillingDate.toISOString(),
      status: subscription.status,
      currentPeriodEnd: new Date(
        (subscription as any).current_period_end * 1000
      ).toISOString(),
    };
  }


  async cancelSubscription(
    bookingId: string,
    userId: string
  ): Promise<{ message: string }> {
    const booking = await Booking.findById(bookingId);

    if (!booking) {
      throw new AppError("Booking not found", 404);
    }


    if (booking.tenant.toString() !== userId) {
      throw new AppError(
        "You are not authorized to cancel this subscription",
        403
      );
    }

    if (!booking.stripeSubscriptionId) {
      throw new AppError("No active subscription found for this booking", 400);
    }


    await stripe.subscriptions.cancel(booking.stripeSubscriptionId);


    booking.isRecurringPayment = false;
    booking.stripeSubscriptionId = undefined;
    booking.nextBillingDate = undefined;
    await booking.save();

    return { message: "Subscription cancelled successfully" };
  }


  async getSubscriptionDetails(
    bookingId: string,
    userId: string
  ): Promise<any> {
    const booking = await Booking.findById(bookingId);

    if (!booking) {
      throw new AppError("Booking not found", 404);
    }


    if (
      booking.tenant.toString() !== userId &&
      booking.landlord.toString() !== userId
    ) {
      throw new AppError(
        "You are not authorized to view this subscription",
        403
      );
    }

    if (!booking.stripeSubscriptionId) {
      throw new AppError("No subscription found for this booking", 404);
    }


    const subscription = await stripe.subscriptions.retrieve(
      booking.stripeSubscriptionId
    );

    return {
      id: subscription.id,
      status: subscription.status,
      currentPeriodStart: new Date(
        subscription.current_period_start * 1000
      ).toISOString(),
      currentPeriodEnd: new Date(
        (subscription as any).current_period_end * 1000
      ).toISOString(),
      cancelAtPeriodEnd: subscription.cancel_at_period_end,
      customerId: subscription.customer,
      items: subscription.items.data.map((item) => ({
        priceId: item.price.id,
        amount: item.price.unit_amount,
        currency: item.price.currency,
        interval: item.price.recurring?.interval,
      })),
    };
  }
}

export const subscriptionService = new SubscriptionService();




export interface ICreateSubscriptionRequest {
  bookingId: string;
}

export interface ICreateSubscriptionResponse {
  subscriptionId: string;
  customerId: string;
  nextBillingDate: string;
  status: string;
  currentPeriodEnd: string;
}

export interface IStripeCustomer {
  id: string;
  email: string;
  name?: string;
}

export interface IStripeProduct {
  id: string;
  name: string;
  description?: string;
}

export interface IStripePrice {
  id: string;
  amount: number;
  currency: string;
  recurring: {
    interval: "month" | "year";
    intervalCount: number;
  };
}

export interface IStripeSubscription {
  id: string;
  status: string;
  customer: string;
  currentPeriodEnd: number;
  currentPeriodStart: number;
  items: {
    data: Array<{
      price: {
        id: string;
        amount: number;
        currency: string;
      };
    }>;
  };
}


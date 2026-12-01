
import { Types } from "mongoose";
import { AppError } from "../../shared/utils/AppError";
import { User } from "../user/user.models";
import { ICreateOrderHomeRequest, IOrderHome, IRespondToOrderRequest } from "./order-home.interface";
import { OrderHome } from "./order-home.model";


const AVAILABLE_PACKAGES = {
  basic: {
    packageId: "basic",
    packageName: "Basic Package",
    price: 5000,
    currency: "BDT",
    features: [
      "7 days property search",
      "Up to 5 property suggestions",
      "Email support",
      "Money-back guarantee",
    ],
    duration: 7,
  },
  premium: {
    packageId: "premium",
    packageName: "Premium Package",
    price: 10000,
    currency: "BDT",
    features: [
      "7 days property search",
      "Up to 10 property suggestions",
      "Priority support",
      "Phone consultation",
      "Money-back guarantee",
    ],
    duration: 7,
  },
  elite: {
    packageId: "elite",
    packageName: "Elite Package",
    price: 15000,
    currency: "BDT",
    features: [
      "7 days property search",
      "Unlimited property suggestions",
      "24/7 priority support",
      "Personal property consultant",
      "Property viewing assistance",
      "Money-back guarantee",
    ],
    duration: 7,
  },
};

export class OrderHomeService {
  
  getAvailablePackages() {
    return Object.values(AVAILABLE_PACKAGES);
  }

  
  async createOrder(
    userId: string,
    orderData: ICreateOrderHomeRequest
  ): Promise<IOrderHome> {
    
    const selectedPackage = AVAILABLE_PACKAGES[orderData.packageId as keyof typeof AVAILABLE_PACKAGES];
    if (!selectedPackage) {
      throw new AppError("Invalid package selected", 400);
    }

    
    const orderDate = new Date();
    const deadline = new Date();
    deadline.setDate(deadline.getDate() + 7);

    const order = await OrderHome.create({
      user: userId,
      listingType: orderData.listingType,
      preferences: orderData.preferences,
      package: selectedPackage,
      orderDate,
      deadline,
      status: "pending",
      paymentStatus: "pending",
      refundEligible: false,
      notes: orderData.notes,
      paymentMethod: orderData.paymentMethod,
    });

    return order;
  }

  
  async getUserOrders(userId: string): Promise<IOrderHome[]> {
    const orders = await OrderHome.find({ user: userId })
      .populate("assignedTo", "name email")
      .populate("suggestions", "title address city images pricePerMonth totalPrice listingType")
      .sort({ createdAt: -1 });

    return orders;
  }

  
  async getAllOrders(
    filters?: {
      status?: string;
      assignedTo?: string;
      listingType?: string;
    }
  ): Promise<IOrderHome[]> {
    const query: any = {};

    if (filters?.status) {
      query.status = filters.status;
    }
    if (filters?.assignedTo) {
      query.assignedTo = filters.assignedTo;
    }
    if (filters?.listingType) {
      query.listingType = filters.listingType;
    }

    const orders = await OrderHome.find(query)
      .populate("user", "name email phone")
      .populate("assignedTo", "name email")
      .populate("suggestions", "title address city images pricePerMonth totalPrice listingType")
      .sort({ createdAt: -1 });

    return orders;
  }

  
  async getOrderById(orderId: string, userId?: string): Promise<IOrderHome> {
    const order = await OrderHome.findById(orderId)
      .populate("user", "name email phone")
      .populate("assignedTo", "name email")
      .populate("suggestions", "title address city images pricePerMonth totalPrice listingType");

    if (!order) {
      throw new AppError("Order not found", 404);
    }

    
    if (userId) {
      const user = await User.findById(userId);
      if (
        order.user.toString() !== userId &&
        user?.role !== "Admin" &&
        user?.role !== "tenant"
      ) {
        throw new AppError("Access denied", 403);
      }
    }

    return order;
  }

  
  async acceptOrder(
    orderId: string,
    assignedToUserId: string
  ): Promise<IOrderHome> {
    const order = await OrderHome.findById(orderId);
    if (!order) {
      throw new AppError("Order not found", 404);
    }

    
    const assignedUser = await User.findById(assignedToUserId);
    if (!assignedUser || assignedUser.role !== "Admin") {
      throw new AppError("Only admin users can be assigned", 400);
    }

    order.assignedTo = new Types.ObjectId(assignedToUserId);
    order.assignedAt = new Date();
    order.status = "accepted";

    await order.save();

    return this.getOrderById(orderId);
  }

  
  async respondToOrder(
    orderId: string,
    userId: string,
    responseData: IRespondToOrderRequest
  ): Promise<IOrderHome> {
    const order = await OrderHome.findById(orderId);
    if (!order) {
      throw new AppError("Order not found", 404);
    }

    
    const user = await User.findById(userId);
    if (
      order.assignedTo?.toString() !== userId &&
      user?.role !== "Admin"
    ) {
      throw new AppError("You are not assigned to this order", 403);
    }

    order.response = responseData.response;
    order.respondedAt = new Date();

    
    if (responseData.suggestions && responseData.suggestions.length > 0) {
      order.suggestions = responseData.suggestions.map(
        (id) => new Types.ObjectId(id)
      );
      order.suggestionsAddedAt = new Date();
      order.status = "in_progress";
    }

    await order.save();

    return this.getOrderById(orderId);
  }

  
  async completeOrder(orderId: string, userId: string): Promise<IOrderHome> {
    const order = await OrderHome.findById(orderId);
    if (!order) {
      throw new AppError("Order not found", 404);
    }

    
    const user = await User.findById(userId);
    if (
      order.assignedTo?.toString() !== userId &&
      user?.role !== "Admin"
    ) {
      throw new AppError("You are not assigned to this order", 403);
    }

    if (order.suggestions.length === 0) {
      throw new AppError("Cannot complete order without suggestions", 400);
    }

    order.status = "completed";
    order.completedAt = new Date();

    await order.save();

    return this.getOrderById(orderId);
  }

  
  async checkRefundEligibility(orderId: string): Promise<{
    eligible: boolean;
    reason?: string;
  }> {
    const order = await OrderHome.findById(orderId);
    if (!order) {
      throw new AppError("Order not found", 404);
    }

    const now = new Date();

    
    if (now > order.deadline) {
      
      if (order.suggestions.length === 0 || order.status !== "completed") {
        order.refundEligible = true;
        await order.save();
        return {
          eligible: true,
          reason: "Deadline passed without suitable suggestions",
        };
      }
    }

    return {
      eligible: order.refundEligible,
      reason: order.refundEligible
        ? "Eligible for refund based on terms"
        : "Not eligible for refund",
    };
  }

  
  async requestRefund(
    orderId: string,
    userId: string,
    reason?: string
  ): Promise<IOrderHome> {
    const order = await OrderHome.findById(orderId);
    if (!order) {
      throw new AppError("Order not found", 404);
    }

    
    if (order.user.toString() !== userId) {
      throw new AppError("Access denied", 403);
    }

    
    const eligibility = await this.checkRefundEligibility(orderId);
    if (!eligibility.eligible) {
      throw new AppError("Order is not eligible for refund", 400);
    }

    order.refundRequested = true;
    order.refundRequestedAt = new Date();
    order.notes = reason ? `${order.notes || ""}\nRefund reason: ${reason}` : order.notes;

    await order.save();

    return this.getOrderById(orderId);
  }

  
  async processRefund(
    orderId: string,
    adminUserId: string
  ): Promise<IOrderHome> {
    const order = await OrderHome.findById(orderId);
    if (!order) {
      throw new AppError("Order not found", 404);
    }

    
    const admin = await User.findById(adminUserId);
    if (!admin || admin.role !== "Admin") {
      throw new AppError("Only admins can process refunds", 403);
    }

    if (!order.refundRequested) {
      throw new AppError("Refund not requested for this order", 400);
    }

    order.refundProcessed = true;
    order.refundProcessedAt = new Date();
    order.refundAmount = order.package.price;
    order.paymentStatus = "refunded";
    order.status = "refunded";

    await order.save();

    return this.getOrderById(orderId);
  }

  
  async updatePaymentStatus(
    orderId: string,
    paymentStatus: "paid" | "failed",
    paymentIntentId?: string,
    transactionId?: string
  ): Promise<IOrderHome> {
    const order = await OrderHome.findById(orderId);
    if (!order) {
      throw new AppError("Order not found", 404);
    }

    order.paymentStatus = paymentStatus;
    if (paymentIntentId) {
      order.paymentIntentId = paymentIntentId;
    }
    if (transactionId) {
      order.transactionId = transactionId;
    }

    await order.save();

    return this.getOrderById(orderId);
  }
}

export const orderHomeService = new OrderHomeService();




import { AppError } from "../../shared/utils/AppError";
import {
  ICreatePaymentMethod,
  IPaymentMethod,
  IPaymentMethodResponse,
  IUpdatePaymentMethod,
} from "./paymentMethod.interface";
import { PaymentMethod } from "./paymentMethod.model";

class PaymentMethodService {
  
  async createPaymentMethod(
    data: ICreatePaymentMethod
  ): Promise<IPaymentMethod> {
    
    const existing = await PaymentMethod.findOne({
      name: { $regex: new RegExp(`^${data.name}$`, "i") },
    });

    if (existing) {
      throw new AppError(
        "A payment method with this name already exists",
        400
      );
    }

    const paymentMethod = await PaymentMethod.create({
      name: data.name,
      type: data.type,
      configurationDetails: data.configurationDetails || {},
      isLive: data.isLive ?? false,
      displayOrder: data.displayOrder ?? 0,
      icon: data.icon,
      description: data.description,
    });

    return paymentMethod;
  }

  
  async getAllPaymentMethods(): Promise<IPaymentMethodResponse[]> {
    const methods = await PaymentMethod.find()
      .sort({ displayOrder: 1, createdAt: 1 })
      .lean();

    return methods.map((method) => this.transformPaymentMethod(method));
  }

  
  async getLivePaymentMethods(): Promise<IPaymentMethodResponse[]> {
    const methods = await PaymentMethod.find({ isLive: true })
      .sort({ displayOrder: 1, createdAt: 1 })
      .lean();

    return methods.map((method) => this.transformPaymentMethod(method));
  }

  
  async getPaymentMethodById(
    id: string
  ): Promise<IPaymentMethodResponse> {
    const method = await PaymentMethod.findById(id).lean();

    if (!method) {
      throw new AppError("Payment method not found", 404);
    }

    return this.transformPaymentMethod(method);
  }

  
  async updatePaymentMethod(
    id: string,
    data: IUpdatePaymentMethod
  ): Promise<IPaymentMethodResponse> {
    const method = await PaymentMethod.findById(id);

    if (!method) {
      throw new AppError("Payment method not found", 404);
    }

    
    if (data.name && data.name !== method.name) {
      const existing = await PaymentMethod.findOne({
        name: { $regex: new RegExp(`^${data.name}$`, "i") },
        _id: { $ne: id },
      });

      if (existing) {
        throw new AppError(
          "A payment method with this name already exists",
          400
        );
      }
    }

    
    if (data.name !== undefined) method.name = data.name;
    if (data.type !== undefined) method.type = data.type;
    if (data.configurationDetails !== undefined)
      method.configurationDetails = data.configurationDetails;
    if (data.isLive !== undefined) method.isLive = data.isLive;
    if (data.displayOrder !== undefined) method.displayOrder = data.displayOrder;
    if (data.icon !== undefined) method.icon = data.icon;
    if (data.description !== undefined) method.description = data.description;

    await method.save();

    const updated = await PaymentMethod.findById(id).lean();
    return this.transformPaymentMethod(updated!);
  }

  
  async deletePaymentMethod(id: string): Promise<void> {
    const method = await PaymentMethod.findById(id);

    if (!method) {
      throw new AppError("Payment method not found", 404);
    }

    
    if (method.isLive) {
      throw new AppError(
        "Cannot delete a live payment method. Set isLive to false first.",
        400
      );
    }

    await PaymentMethod.findByIdAndDelete(id);
  }

  
  private transformPaymentMethod(method: any): IPaymentMethodResponse {
    return {
      id: method._id.toString(),
      name: method.name,
      type: method.type,
      isLive: method.isLive,
      displayOrder: method.displayOrder,
      icon: method.icon,
      description: method.description,
      createdAt: method.createdAt.toISOString(),
      updatedAt: method.updatedAt.toISOString(),
    };
  }
}

export const paymentMethodService = new PaymentMethodService();


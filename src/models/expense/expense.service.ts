

import { Types } from "mongoose";
import { AppError } from "../../shared/utils/AppError";
import { Property } from "../property/property.model";
import { User } from "../user/user.models";
import {
  ICreateExpense,
  IExpense,
  IExpenseFilters,
  IExpenseResponse,
  IExpenseSummary,
  IUpdateExpense,
} from "./expense.interface";
import { Expense } from "./expense.model";

class ExpenseService {
  
  async createExpense(
    userId: string,
    userRole: "landlord" | "admin" | "support",
    data: ICreateExpense
  ): Promise<IExpense> {
    const { propertyId, title, description, amount, currency, category, dateIncurred, attachmentURL, isRecurring } = data;

    
    const property = await Property.findById(propertyId);
    if (!property) {
      throw new AppError("Property not found", 404);
    }

    
    const landlord = await User.findById(property.owner);
    if (!landlord) {
      throw new AppError("Landlord not found", 404);
    }

    
    if (userRole === "landlord" && property.owner.toString() !== userId) {
      throw new AppError(
        "You are not authorized to create expenses for this property",
        403
      );
    }

    
    const expense = await Expense.create({
      propertyId: new Types.ObjectId(propertyId),
      landlordId: new Types.ObjectId(property.owner.toString()),
      title,
      description,
      amount,
      currency: currency || "BDT",
      category,
      dateIncurred: new Date(dateIncurred),
      attachmentURL,
      isRecurring: isRecurring || false,
      isDeleted: false,
    });

    return expense;
  }

  
  async getExpenses(
    filters: IExpenseFilters,
    userId?: string,
    userRole?: "tenant" | "landlord" | "admin" | "support"
  ): Promise<{
    expenses: IExpenseResponse[];
    total: number;
    totalPages: number;
    page: number;
    limit: number;
  }> {
    const {
      page = 1,
      limit = 10,
      propertyId,
      landlordId,
      category,
      startDate,
      endDate,
      isRecurring,
      sortBy = "dateIncurred",
      sortOrder = "desc",
    } = filters;

    const query: Record<string, unknown> = {
      isDeleted: false, 
    };

    
    if (propertyId) query.propertyId = new Types.ObjectId(propertyId);
    if (category) query.category = category;
    if (isRecurring !== undefined) query.isRecurring = isRecurring;
    if (startDate || endDate) {
      query.dateIncurred = {};
      if (startDate) (query.dateIncurred as Record<string, Date>).$gte = new Date(startDate);
      if (endDate) (query.dateIncurred as Record<string, Date>).$lte = new Date(endDate);
    }

    
    if (userRole === "landlord" && userId && !landlordId) {
      
      query.landlordId = new Types.ObjectId(userId);
    } else if (landlordId) {
      query.landlordId = new Types.ObjectId(landlordId);
    }
    

    const skip = (page - 1) * limit;
    const sort: Record<string, 1 | -1> = {
      [sortBy]: sortOrder === "desc" ? -1 : 1,
    };

    const [expenses, total] = await Promise.all([
      Expense.find(query)
        .populate("propertyId", "title address")
        .populate("landlordId", "name email")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),
      Expense.countDocuments(query),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      expenses: expenses.map((exp) => this.transformExpense(exp)),
      total,
      totalPages,
      page,
      limit,
    };
  }

  
  async getExpenseById(
    expenseId: string,
    userId?: string,
    userRole?: "tenant" | "landlord" | "admin" | "support"
  ): Promise<IExpenseResponse> {
    const expense = await Expense.findOne({
      _id: expenseId,
      isDeleted: false,
    })
      .populate("propertyId", "title address")
      .populate("landlordId", "name email")
      .lean();

    if (!expense) {
      throw new AppError("Expense not found", 404);
    }

    
    if (userRole === "landlord" && userId) {
      if (expense.landlordId.toString() !== userId) {
        throw new AppError(
          "You are not authorized to view this expense",
          403
        );
      }
    }
    

    return this.transformExpense(expense);
  }

  
  async updateExpense(
    expenseId: string,
    data: IUpdateExpense,
    userId: string,
    userRole: "landlord" | "admin" | "support"
  ): Promise<IExpenseResponse> {
    const expense = await Expense.findOne({
      _id: expenseId,
      isDeleted: false,
    });

    if (!expense) {
      throw new AppError("Expense not found", 404);
    }

    
    if (userRole === "landlord") {
      if (expense.landlordId.toString() !== userId) {
        throw new AppError(
          "You are not authorized to update this expense",
          403
        );
      }
    }

    
    if (data.title !== undefined) expense.title = data.title;
    if (data.description !== undefined) expense.description = data.description;
    if (data.amount !== undefined) expense.amount = data.amount;
    if (data.currency !== undefined) expense.currency = data.currency;
    if (data.category !== undefined) expense.category = data.category;
    if (data.dateIncurred !== undefined) expense.dateIncurred = new Date(data.dateIncurred);
    if (data.attachmentURL !== undefined) expense.attachmentURL = data.attachmentURL;
    if (data.isRecurring !== undefined) expense.isRecurring = data.isRecurring;

    await expense.save();

    
    const updatedExpense = await Expense.findById(expenseId)
      .populate("propertyId", "title address")
      .populate("landlordId", "name email")
      .lean();

    return this.transformExpense(updatedExpense!);
  }

  
  async deleteExpense(
    expenseId: string,
    userId: string,
    userRole: "landlord" | "admin" | "support"
  ): Promise<void> {
    const expense = await Expense.findOne({
      _id: expenseId,
      isDeleted: false,
    });

    if (!expense) {
      throw new AppError("Expense not found", 404);
    }

    
    if (userRole === "landlord") {
      if (expense.landlordId.toString() !== userId) {
        throw new AppError(
          "You are not authorized to delete this expense",
          403
        );
      }
    }

    
    expense.isDeleted = true;
    expense.deletedAt = new Date();
    expense.deletedBy = new Types.ObjectId(userId);
    await expense.save();
  }

  
  async getExpenseSummary(
    filters: {
      propertyId?: string;
      landlordId?: string;
      startDate?: Date;
      endDate?: Date;
    },
    userId?: string,
    userRole?: "landlord" | "admin" | "support"
  ): Promise<IExpenseSummary> {
    const { propertyId, landlordId, startDate, endDate } = filters;

    const query: Record<string, unknown> = {
      isDeleted: false,
    };

    
    if (propertyId) query.propertyId = new Types.ObjectId(propertyId);
    if (startDate || endDate) {
      query.dateIncurred = {};
      if (startDate) (query.dateIncurred as Record<string, Date>).$gte = new Date(startDate);
      if (endDate) (query.dateIncurred as Record<string, Date>).$lte = new Date(endDate);
    }

    
    if (userRole === "landlord" && userId && !landlordId) {
      query.landlordId = new Types.ObjectId(userId);
    } else if (landlordId) {
      query.landlordId = new Types.ObjectId(landlordId);
    }

    
    const totalExpensesResult = await Expense.aggregate([
      { $match: query },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);
    const totalExpenses = totalExpensesResult[0]?.total || 0;

    
    const categoryBreakdown = await Expense.aggregate([
      { $match: query },
      {
        $group: {
          _id: "$category",
          total: { $sum: "$amount" },
        },
      },
    ]);

    const totalByCategory: Record<string, number> = {
      tax: 0,
      utility: 0,
      maintenance: 0,
      renovation: 0,
      marketing: 0,
      insurance: 0,
      legal: 0,
      management: 0,
      other: 0,
    };

    categoryBreakdown.forEach((item) => {
      totalByCategory[item._id] = item.total;
    });

    
    const propertyBreakdown = await Expense.aggregate([
      { $match: query },
      {
        $lookup: {
          from: "properties",
          localField: "propertyId",
          foreignField: "_id",
          as: "property",
        },
      },
      { $unwind: "$property" },
      {
        $group: {
          _id: "$propertyId",
          propertyTitle: { $first: "$property.title" },
          total: { $sum: "$amount" },
        },
      },
      { $sort: { total: -1 } },
    ]);

    
    const monthlyBreakdown = await Expense.aggregate([
      { $match: query },
      {
        $group: {
          _id: {
            year: { $year: "$dateIncurred" },
            month: { $month: "$dateIncurred" },
          },
          total: { $sum: "$amount" },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]);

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

    const monthlyData = monthlyBreakdown.map((item) => {
      const year = item._id.year;
      const month = item._id.month;
      const monthKey = `${year}-${String(month).padStart(2, "0")}`;
      return {
        month: monthKey,
        monthLabel: `${monthNames[month - 1]} ${year}`,
        total: item.total,
      };
    });

    
    const recurringQuery = { ...query, isRecurring: true };
    const recurringResult = await Expense.aggregate([
      { $match: recurringQuery },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);
    const recurringExpenses = recurringResult[0]?.total || 0;

    return {
      totalExpenses,
      totalByCategory: totalByCategory as any,
      totalByProperty: propertyBreakdown.map((item) => ({
        propertyId: item._id.toString(),
        propertyTitle: item.propertyTitle,
        total: item.total,
      })),
      monthlyBreakdown: monthlyData,
      recurringExpenses,
      dateRange: {
        startDate: startDate ? startDate.toISOString() : new Date(0).toISOString(),
        endDate: endDate ? endDate.toISOString() : new Date().toISOString(),
      },
    };
  }

  
  private transformExpense(expense: any): IExpenseResponse {
    return {
      id: expense._id.toString(),
      propertyId: expense.propertyId._id
        ? expense.propertyId._id.toString()
        : expense.propertyId.toString(),
      property: {
        id: expense.propertyId._id
          ? expense.propertyId._id.toString()
          : expense.propertyId.toString(),
        title: expense.propertyId.title || "Unknown Property",
        address: expense.propertyId.address || "Unknown Address",
      },
      landlordId: expense.landlordId._id
        ? expense.landlordId._id.toString()
        : expense.landlordId.toString(),
      landlord: {
        id: expense.landlordId._id
          ? expense.landlordId._id.toString()
          : expense.landlordId.toString(),
        name: expense.landlordId.name || "Unknown Landlord",
        email: expense.landlordId.email || "",
      },
      title: expense.title,
      description: expense.description,
      amount: expense.amount,
      currency: expense.currency,
      category: expense.category,
      dateIncurred: expense.dateIncurred.toISOString(),
      attachmentURL: expense.attachmentURL,
      isRecurring: expense.isRecurring,
      createdAt: expense.createdAt.toISOString(),
      updatedAt: expense.updatedAt.toISOString(),
    };
  }
}

export const expenseService = new ExpenseService();


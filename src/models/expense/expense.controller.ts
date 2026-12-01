

import { NextFunction, Request, Response } from "express";
import { AppError } from "../../shared/utils/AppError";
import { validateRequest } from "../../shared/middleware/validateRequest";
import { catchAsync } from "../../shared/utils/catchAsync";
import sendResponse from "../../shared/utils/sendResponse";
import {
  CreateExpenseSchema,
  UpdateExpenseSchema,
  ExpenseIdSchema,
  ExpenseFiltersSchema,
  ExpenseSummarySchema,
  CreateExpenseInput,
  UpdateExpenseInput,
  ExpenseFiltersInput,
  ExpenseSummaryInput,
} from "./expense.validation";
import { expenseService } from "./expense.service";

class ExpenseController {
  
  createExpense = [
    validateRequest(CreateExpenseSchema, "body"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      const userRole = req.user?.role as
        | "tenant"
        | "landlord"
        | "admin"
        | "support";

      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      
      if (!["landlord", "admin", "support"].includes(userRole)) {
        return next(new AppError("Insufficient permissions", 403));
      }

      const expense = await expenseService.createExpense(
        userId,
        userRole as "landlord" | "admin" | "support",
        req.body as CreateExpenseInput
      );

      sendResponse(res, 201, "Expense created successfully", expense);
    }),
  ];

  
  getExpenses = [
    validateRequest(ExpenseFiltersSchema, "query"),
    catchAsync(
      async (
        req: Request<any, any, any, ExpenseFiltersInput>,
        res: Response,
        next: NextFunction
      ) => {
        const userId = req.user?.userId;
        const userRole = req.user?.role as
          | "tenant"
          | "landlord"
          | "admin"
          | "support";

        const filters = req.query as ExpenseFiltersInput;
        const result = await expenseService.getExpenses(
          filters,
          userId,
          userRole
        );

        sendResponse(
          res,
          200,
          "Expenses retrieved successfully",
          result.expenses,
          {
            page: result.page,
            limit: result.limit,
            total: result.total,
            totalPages: result.totalPages,
          }
        );
      }
    ),
  ];

  
  getExpenseById = [
    validateRequest(ExpenseIdSchema, "params"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      const userRole = req.user?.role as
        | "tenant"
        | "landlord"
        | "admin"
        | "support";

      const { id } = req.params;
      const expense = await expenseService.getExpenseById(
        id,
        userId,
        userRole
      );

      sendResponse(res, 200, "Expense retrieved successfully", expense);
    }),
  ];

  
  updateExpense = [
    validateRequest(ExpenseIdSchema, "params"),
    validateRequest(UpdateExpenseSchema, "body"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      const userRole = req.user?.role as
        | "tenant"
        | "landlord"
        | "admin"
        | "support";

      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      
      if (!["landlord", "admin", "support"].includes(userRole)) {
        return next(new AppError("Insufficient permissions", 403));
      }

      const { id } = req.params;
      const updatedExpense = await expenseService.updateExpense(
        id,
        req.body as UpdateExpenseInput,
        userId,
        userRole as "landlord" | "admin" | "support"
      );

      sendResponse(res, 200, "Expense updated successfully", updatedExpense);
    }),
  ];

  
  deleteExpense = [
    validateRequest(ExpenseIdSchema, "params"),
    catchAsync(async (req: Request, res: Response, next: NextFunction) => {
      const userId = req.user?.userId;
      const userRole = req.user?.role as
        | "tenant"
        | "landlord"
        | "admin"
        | "support";

      if (!userId) {
        return next(new AppError("Authentication required", 401));
      }

      
      if (!["landlord", "admin", "support"].includes(userRole)) {
        return next(new AppError("Insufficient permissions", 403));
      }

      const { id } = req.params;
      await expenseService.deleteExpense(
        id,
        userId,
        userRole as "landlord" | "admin" | "support"
      );

      sendResponse(res, 200, "Expense deleted successfully", null);
    }),
  ];

  
  getExpenseSummary = [
    validateRequest(ExpenseSummarySchema, "query"),
    catchAsync(
      async (
        req: Request<any, any, any, ExpenseSummaryInput>,
        res: Response,
        next: NextFunction
      ) => {
        const userId = req.user?.userId;
        const userRole = req.user?.role as
          | "tenant"
          | "landlord"
          | "admin"
          | "support";

        const filters = {
          propertyId: req.query.propertyId,
          landlordId: req.query.landlordId,
          startDate: req.query.startDate ? new Date(req.query.startDate as string) : undefined,
          endDate: req.query.endDate ? new Date(req.query.endDate as string) : undefined,
        };

        const summary = await expenseService.getExpenseSummary(
          filters,
          userId,
          userRole
        );

        sendResponse(res, 200, "Expense summary retrieved successfully", summary);
      }
    ),
  ];
}

export const expenseController = new ExpenseController();


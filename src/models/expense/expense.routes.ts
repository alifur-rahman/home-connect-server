

import { Router } from "express";
import { authMiddleware } from "../../shared/middleware/auth.middleware";
import { checkRole } from "../../shared/middleware/checkRole.middleware";
import { expenseController } from "./expense.controller";

const router = Router();






router.post(
  "/",
  authMiddleware,
  checkRole(["landlord", "admin", "support"]),
  expenseController.createExpense
);


router.get("/", authMiddleware, expenseController.getExpenses);


router.get("/summary", authMiddleware, expenseController.getExpenseSummary);


router.get("/:id", authMiddleware, expenseController.getExpenseById);


router.patch(
  "/:id",
  authMiddleware,
  checkRole(["landlord", "admin", "support"]),
  expenseController.updateExpense
);


router.delete(
  "/:id",
  authMiddleware,
  checkRole(["landlord", "admin", "support"]),
  expenseController.deleteExpense
);

export const expenseRoutes = router;


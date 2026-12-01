

import { Router } from "express";
import { authMiddleware } from "../../shared/middleware/auth.middleware";
import { checkRole } from "../../shared/middleware/checkRole.middleware";
import { escrowController } from "../payment/escrow.controller";
import { adminController } from "./admin.controller";

const router = Router();


router.use(authMiddleware);






router.post("/cache/clear", checkRole(["admin"]), adminController.clearCache);
router.get("/stats", checkRole(["admin"]), adminController.getAdminStats);


router.get("/properties/pending", adminController.getPendingProperties);


router.get(
  "/properties/:id",
  checkRole(["admin", "support"]),
  adminController.getPropertyForReview,
);


router.patch(
  "/properties/:id/verify",
  checkRole(["admin", "support"]),
  adminController.verifyProperty,
);


router.post("/properties/:id/documents", adminController.addDocument);


router.delete("/properties/:id/documents", adminController.removeDocument);




router.get("/escrow/stats", escrowController.getEscrowStats);


router.get("/escrow/disputed", escrowController.getDisputedPayments);


router.post("/escrow/:id/resolve", escrowController.resolveDispute);


router.post("/escrow/:id/release", escrowController.manualRelease);


router.post("/escrow/:id/refund", escrowController.refundPayment);




router.get(
  "/users",
  checkRole(["admin", "support"]),
  adminController.getAllUsers,
);


router.get("/users/stats", checkRole(["admin", "support"]), adminController.getUserStats);


router.get("/users/:id", checkRole(["admin", "support"]), adminController.getUserById);


router.patch("/users/:id/status", adminController.updateUserStatus);


router.delete("/users/:id", adminController.deleteUser);


router.patch("/users/:id/restore", adminController.restoreUser);


router.post("/users/create-staff", adminController.createStaffAccount);

export const adminRoutes = router;

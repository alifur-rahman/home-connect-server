

import { Router } from "express";
import { adminRoutes } from "../models/admin/admin.routes";
import { AIRoutes } from "../models/ai/ai.routes";
import { authRoutes } from "../models/auth/auth.routes";
import { blogRoutes } from "../models/blog/blog.routes";
import { bookingRoutes } from "../models/booking/booking.routes";
import { chatRoutes } from "../models/chat/chat.routes";
import { ContactRoutes } from "../models/contact/contact.routes";
import { dashboardRoutes } from "../models/dashboard/dashboard.routes";
import { expenseRoutes } from "../models/expense/expense.routes";
import { financialRoutes } from "../models/financial/financial.routes";
import { inquiryRoutes } from "../models/inquiry/inquiry.routes";
import { maintenanceRoutes } from "../models/maintenance/maintenance.routes";
import { newsletterRoutes } from "../models/newsletter/newsletter.routes";
import { notificationRoutes } from "../models/notification/notification.routes";
import { orderHomeRoutes } from "../models/order-home/order-home.routes";
import { paymentRoutes } from "../models/payment/payment.routes";
import { paymentMethodRoutes } from "../models/payment/paymentMethod.routes";
import { pollRoutes } from "../models/poll/poll.routes";
import { propertyRoutes } from "../models/property/property.routes";
import { settingsRoutes } from "../models/settings/settings.routes";
import { subscriptionRoutes } from "../models/subscription/subscription.routes";
import { supportRoutes } from "../models/support/support.routes";
import { tourRoutes } from "../models/tour/tour.routes";
import { uploadRoutes } from "../models/upload/upload.routes";
import { userRoutes } from "../models/user/user.route";

const router = Router();


router.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server is healthy 🟢",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
});


import { ContentRoutes } from "../models/content/content.routes";

const moduleRoutes = [
  {
    path: "/content",
    route: ContentRoutes,
  },
];

moduleRoutes.forEach((route) => {
  router.use(route.path, route.route);
});

router.use("/admin", adminRoutes);
router.use("/auth", authRoutes);
router.use("/users", userRoutes);
router.use("/properties", propertyRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/ai", AIRoutes);

router.use("/bookings", bookingRoutes);
router.use("/orders", orderHomeRoutes);
router.use("/payments", paymentRoutes);
router.use("/maintenance", maintenanceRoutes);
router.use("/expenses", expenseRoutes);
router.use("/financial", financialRoutes);
router.use("/subscriptions", subscriptionRoutes);
router.use("/payment-methods", paymentMethodRoutes);

router.use("/upload", uploadRoutes);
router.use("/chat", chatRoutes);
router.use("/notifications", notificationRoutes);
router.use("/support", supportRoutes);
router.use("/polls", pollRoutes);
router.use("/blogs", blogRoutes);
router.use("/settings", settingsRoutes);
router.use("/newsletter", newsletterRoutes);
router.use("/inquiries", inquiryRoutes);
router.use("/contact", ContactRoutes);
router.use("/tours", tourRoutes);


router.use("*", (req, res) => {
  res.status(404).json({
    success: false,
    error: `API route ${req.originalUrl} not found  ayta shihab er jonno🚫`,
  });
});

export const globalRoute = router;

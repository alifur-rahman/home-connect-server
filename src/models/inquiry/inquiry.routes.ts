import express from 'express';
import { authMiddleware, requireRole } from '../../shared/middleware/auth.middleware';
import { InquiryController } from './inquiry.controller';

const router = express.Router();

router.post(
  '/',
  authMiddleware,
  requireRole(['tenant']),
  InquiryController.createInquiry
);

router.get(
  '/my-inquiries',
  authMiddleware,

  InquiryController.getMyInquiries
);

router.patch(
  '/:id/status',
  authMiddleware,
  InquiryController.updateStatus
);

router.patch(
  '/:id/reply',
  authMiddleware,
  requireRole(['landlord', 'admin']),
  InquiryController.replyToInquiry
);

export const inquiryRoutes = router;

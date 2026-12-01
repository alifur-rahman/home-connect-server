
import { emailService } from "../../shared/utils/email";
import {
  getBookingNotificationTemplate,
  getInquiryNotificationTemplate,
  getOfferDecisionTemplate,
  getTourConfirmationTemplate,
  getTourNotificationTemplate
} from "../../shared/utils/emailTemplates";
import { Property } from "../property/property.model";
import { User } from "../user/user.models";
import { notificationService } from "./notification.service";

export class InteractionNotificationService {
  /**
   * Notify a Landlord when a Tenant performs an action (Inquiry, Tour Request, Booking Request)
   */
  static async notifyLandlordOfRequest(params: {
    tenantId: string;
    landlordId: string;
    propertyId: string;
    type: 'inquiry' | 'tour' | 'booking';
    details: any;
  }) {
    try {
      const [tenant, landlord, property] = await Promise.all([
        User.findById(params.tenantId),
        User.findById(params.landlordId),
        Property.findById(params.propertyId)
      ]);

      if (!tenant || !landlord || !property) return;

      const propertyTitle = property.title;

      // 1. System Notification
      let title = '';
      let message = '';
      let link = '';

      switch (params.type) {
        case 'inquiry':
          title = 'New Property Inquiry';
          message = `${tenant.name} sent an inquiry for ${propertyTitle}`;
          link = `/dashboard/inquiries`;
          break;
        case 'tour':
          title = 'New Tour Request';
          message = `${tenant.name} requested a visit to ${propertyTitle}`;
          link = `/dashboard/property-tours`;
          break;
        case 'booking':
          title = 'New Booking Application';
          message = `${tenant.name} applied to book ${propertyTitle}`;
          link = `/dashboard/bookings`;
          break;
      }

      await notificationService.createNotification({
        recipient: params.landlordId,
        sender: params.tenantId,
        type: params.type as any,
        title,
        message,
        link,
        data: { propertyId: params.propertyId }
      });

      // 2. Email Notification
      let emailHtml = '';
      let emailSubject = '';

      switch (params.type) {
        case 'inquiry':
          emailSubject = `New Inquiry: ${propertyTitle}`;
          emailHtml = getInquiryNotificationTemplate({
            buyerName: tenant.name,
            propertyName: propertyTitle,
            message: params.details.message,
            type: params.details.type || 'general'
          });
          break;
        case 'tour':
          emailSubject = `Visit Requested: ${propertyTitle}`;
          emailHtml = getTourNotificationTemplate({
            tenantName: tenant.name,
            propertyName: propertyTitle,
            preferredDate: params.details.preferredDate,
            notes: params.details.notes
          });
          break;
        case 'booking':
          emailSubject = `New Application: ${propertyTitle}`;
          emailHtml = getBookingNotificationTemplate({
            tenantName: tenant.name,
            propertyName: propertyTitle,
            startDate: params.details.startDate,
            endDate: params.details.endDate,
            totalAmount: params.details.totalAmount,
            currency: params.details.currency || '৳'
          });
          break;
      }

      await emailService.sendEmail({
        to: landlord.email,
        subject: emailSubject,
        html: emailHtml
      });

    } catch (error) {
      console.error(`[InteractionNotification] Error notifying landlord:`, error);
    }
  }

  /**
   * Notify a Tenant when a Landlord approves or confirms a request (Tour Confirmation, Booking Approval)
   */
  static async notifyTenantOfAction(params: {
    tenantId: string;
    landlordId: string;
    propertyId: string;
    type: 'tour_confirmed' | 'booking_approved' | 'offer_accepted' | 'offer_rejected' | 'inquiry_reply';
    details: any;
  }) {
    try {
      const [tenant, landlord, property] = await Promise.all([
        User.findById(params.tenantId),
        User.findById(params.landlordId),
        Property.findById(params.propertyId)
      ]);

      if (!tenant || !landlord || !property) return;

      const propertyTitle = property.title;

      // 1. System Notification
      let title = '';
      let message = '';
      let link = '';

      switch (params.type) {
        case 'tour_confirmed':
          title = 'Visit Confirmed! ✅';
          message = `Your visit to ${propertyTitle} has been confirmed for ${params.details.date}`;
          link = `/dashboard/my-tours`;
          break;
        case 'booking_approved':
          title = 'Booking Approved! 🎉';
          message = `Great news! Your booking for ${propertyTitle} has been approved.`;
          link = `/dashboard/my-bookings`;
          break;
        case 'offer_accepted':
          title = 'Offer Accepted! 💰';
          message = `Your offer for ${propertyTitle} has been accepted!`;
          link = `/dashboard/inquiries`;
          break;
        case 'offer_rejected':
          title = 'Offer Update';
          message = `Your offer for ${propertyTitle} was not accepted.`;
          link = `/dashboard/inquiries`;
          break;
        case 'inquiry_reply':
          title = 'New Reply to your Inquiry 💬';
          message = `You have a new reply from the landlord regarding ${propertyTitle}`;
          link = `/dashboard/inquiries`;
          break;
      }

      await notificationService.createNotification({
        recipient: params.tenantId,
        sender: params.landlordId,
        type: 'booking',
        title,
        message,
        link,
        data: { propertyId: params.propertyId }
      });

      // 2. Email Notification
      let emailHtml = '';
      let emailSubject = '';

      if (params.type === 'tour_confirmed') {
        emailSubject = `Visit Confirmed: ${propertyTitle}`;
        emailHtml = getTourConfirmationTemplate({
          tenantName: tenant.name,
          propertyName: propertyTitle,
          date: params.details.date,
          landlordName: landlord.name
        });
      } else if (params.type === 'booking_approved') {
        // We might need a template for booking approval specifically
        emailSubject = `Booking Approved: ${propertyTitle}`;
        emailHtml = `
          <h3>Congratulations!</h3>
          <p>Your booking request for <b>${propertyTitle}</b> has been approved by the landlord.</p>
          <p>Please check your dashboard for next steps.</p>
        `;
      } else if (params.type === 'offer_accepted' || params.type === 'offer_rejected') {
        const isAccepted = params.type === 'offer_accepted';
        emailSubject = isAccepted ? `Offer Accepted: ${propertyTitle}` : `Offer Update: ${propertyTitle}`;
        emailHtml = getOfferDecisionTemplate({
          buyerName: tenant.name,
          propertyName: propertyTitle,
          status: isAccepted ? 'accepted' : 'rejected',
          offeredPrice: params.details.offeredPrice,
          currency: params.details.currency,
          sellerName: landlord.name
        });
      } else if (params.type === 'inquiry_reply') {
        emailSubject = `New Reply: ${propertyTitle}`;
        emailHtml = `
          <h3>New Reply from Landlord</h3>
          <p><b>${landlord.name}</b> has replied to your inquiry for <b>${propertyTitle}</b>:</p>
          <blockquote style="border-left: 4px solid #ccc; padding-left: 10px; margin: 10px 0;">
            ${params.details.message}
          </blockquote>
          <p>Login to your dashboard to view details.</p>
        `;
      }

      await emailService.sendEmail({
        to: tenant.email,
        subject: emailSubject,
        html: emailHtml
      });

    } catch (error) {
      console.error(`[InteractionNotification] Error notifying tenant:`, error);
    }
  }
}

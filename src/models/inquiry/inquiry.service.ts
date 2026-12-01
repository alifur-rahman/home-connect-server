import { StatusCodes } from 'http-status-codes';
import { AppError } from '../../shared/utils/AppError';
import { InteractionNotificationService } from '../notification/interactionNotification.service';
import { Property } from '../property/property.model';
import { IInquiry, InquiryStatus } from './inquiry.interface';
import { Inquiry } from './inquiry.model';


const createInquiry = async (
  buyerId: string,
  payload: Partial<IInquiry>
): Promise<IInquiry> => {
  const property = await Property.findById(payload.property);

  if (!property) {
    throw new AppError('Property not found', StatusCodes.NOT_FOUND);
  }

  // Allow both rent and sale inquiries
  // if (property.listingType !== 'sale') { ... }

  if (property.ownerId.toString() === buyerId) {
    throw new AppError('You cannot make an inquiry on your own property', StatusCodes.BAD_REQUEST);
  }

  const sellerId = property.ownerId;

  const inquiry = await Inquiry.create({
    ...payload,
    buyer: buyerId,
    seller: sellerId,
    status: InquiryStatus.PENDING,
  });

  // Notify Seller (Optional)
  try {
    await InteractionNotificationService.notifyLandlordOfRequest({
      tenantId: buyerId,
      landlordId: sellerId,
      propertyId: property._id.toString(),
      type: payload.type || 'inquiry',
      details: {
        message: payload.message,
        type: payload.type || 'general'
      }
    });
  } catch (notifError) {
    console.error("Inquiry notification failed:", notifError);
  }

  return inquiry;
};

const getInquiriesForUser = async (userId: string): Promise<IInquiry[]> => {

  const inquiries = await Inquiry.find({
    $or: [{ buyer: userId }, { seller: userId }]
  })
    .populate('property', 'title images price location city')
    .populate('buyer', 'name email phone avatar')
    .populate('seller', 'name email phone avatar')
    .sort({ createdAt: -1 });

  return inquiries;
};

const getInquiryById = async (id: string): Promise<IInquiry | null> => {
  const inquiry = await Inquiry.findById(id)
    .populate('property')
    .populate('buyer', 'name email phone avatar')
    .populate('seller', 'name email phone avatar');

  return inquiry;
};

const updateInquiryStatus = async (
  inquiryId: string,
  sellerId: string,
  status: InquiryStatus
): Promise<IInquiry> => {
  const inquiry = await Inquiry.findById(inquiryId).populate('property');

  if (!inquiry) {
    throw new AppError('Inquiry not found', StatusCodes.NOT_FOUND);
  }

  if (inquiry.seller.toString() !== sellerId) {
    throw new AppError('You are not authorized to update this inquiry', StatusCodes.FORBIDDEN);
  }

  inquiry.status = status;
  await inquiry.save();

  // If it's an offer, notify the buyer about the decision
  if (inquiry.type === 'offer') {
    let notificationType: 'offer_accepted' | 'offer_rejected' | null = null;
    if (status === InquiryStatus.ACCEPTED) notificationType = 'offer_accepted';
    if (status === InquiryStatus.REJECTED) notificationType = 'offer_rejected';

    if (notificationType) {
      const property = inquiry.property as any;
      try {
        await InteractionNotificationService.notifyTenantOfAction({
          tenantId: inquiry.buyer.toString(),
          landlordId: sellerId,
          propertyId: property._id.toString(),
          type: notificationType,
          details: {
            offeredPrice: inquiry.offeredPrice,
            currency: property.currency || '$'
          }
        });
      } catch (notifError) {
        console.error("Offer decision notification failed:", notifError);
      }
    }
  }

  return inquiry;
};

const replyToInquiry = async (
  inquiryId: string,
  sellerId: string,
  message: string
): Promise<IInquiry> => {
  const inquiry = await Inquiry.findById(inquiryId).populate('property');

  if (!inquiry) {
    throw new AppError('Inquiry not found', StatusCodes.NOT_FOUND);
  }

  if (inquiry.seller.toString() !== sellerId) {
    throw new AppError('You are not authorized to reply to this inquiry', StatusCodes.FORBIDDEN);
  }

  // Update status if it was pending
  if (inquiry.status === InquiryStatus.PENDING) {
    inquiry.status = InquiryStatus.RESPONDED;
    await inquiry.save();
  }

  // Notify Tenant
  try {
    const property = inquiry.property as any;
    await InteractionNotificationService.notifyTenantOfAction({
      tenantId: inquiry.buyer.toString(),
      landlordId: sellerId,
      propertyId: property._id.toString(),
      type: 'inquiry_reply',
      details: {
        message: message
      }
    });
  } catch (error) {
    console.error("Reply notification failed", error);
  }

  return inquiry;
};

export const InquiryService = {
  createInquiry,
  getInquiriesForUser,
  getInquiryById,
  updateInquiryStatus,
  replyToInquiry
};

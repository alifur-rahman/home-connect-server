import { Schema, model } from 'mongoose';
import { IInquiry, InquiryStatus } from './inquiry.interface';

const inquirySchema = new Schema<IInquiry>(
  {
    buyer: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    seller: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    property: {
      type: Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
    },
    type: {
      type: String,
      enum: ['general', 'offer'],
      default: 'general',
      required: true,
    },
    offeredPrice: {
      type: Number,
      required: function (this: IInquiry) {
        return this.type === 'offer';
      },
    },
    message: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(InquiryStatus),
      default: InquiryStatus.PENDING,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: function (doc, ret: any) {
        ret.id = ret._id?.toString() || doc._id?.toString() || doc.id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      virtuals: true,
      transform: function (doc, ret: any) {
        ret.id = ret._id?.toString() || doc._id?.toString() || doc.id;
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const Inquiry = model<IInquiry>('Inquiry', inquirySchema);

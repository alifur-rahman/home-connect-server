

import { model, models, Schema, Types } from "mongoose";

export interface IPollVoteDocument extends Document {
  pollId: Types.ObjectId;
  userId: Types.ObjectId;
  optionId: Types.ObjectId;
  propertyId?: Types.ObjectId;
  votedAt: Date;
  isAnonymous: boolean;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const PollVoteSchema = new Schema<IPollVoteDocument>(
  {
    pollId: {
      type: Schema.Types.ObjectId,
      ref: "Poll",
      required: [true, "Poll ID is required"],
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User ID is required"],
      index: true,
    },
    optionId: {
      type: Schema.Types.ObjectId,
      required: [true, "Option ID is required"],
      index: true,
    },
    propertyId: {
      type: Schema.Types.ObjectId,
      ref: "Property",
      index: true,
    },
    votedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    isAnonymous: {
      type: Boolean,
      default: false,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: function (doc, ret) {
        ret.id = ret._id;
        if ("_id" in ret) {
          delete (ret as any)._id;
        }
        if ("__v" in ret) {
          delete (ret as any).__v;
        }
        return ret;
      },
    },
  }
);



PollVoteSchema.index({ pollId: 1, userId: 1, optionId: 1 }, { unique: true });


PollVoteSchema.index({ pollId: 1, optionId: 1 }); 
PollVoteSchema.index({ userId: 1, createdAt: -1 }); 
PollVoteSchema.index({ pollId: 1, isDeleted: 1 }); 

export const PollVote =
  models.PollVote || model<IPollVoteDocument>("PollVote", PollVoteSchema);
export default PollVote;


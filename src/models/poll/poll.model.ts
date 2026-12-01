

import { model, models, Schema } from "mongoose";
import { IPollDocument } from "./poll.interface";

const PollOptionSchema = new Schema(
  {
    text: {
      type: String,
      required: [true, "Option text is required"],
      trim: true,
      minlength: [1, "Option text must be at least 1 character"],
      maxlength: [500, "Option text cannot exceed 500 characters"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, "Option description cannot exceed 1000 characters"],
    },
    imageUrl: {
      type: String,
      trim: true,
    },
  },
  { _id: true, timestamps: false }
);

const PollSchema = new Schema<IPollDocument>(
  {
    
    title: {
      type: String,
      required: [true, "Poll title is required"],
      trim: true,
      minlength: [10, "Title must be at least 10 characters"],
      maxlength: [200, "Title cannot exceed 200 characters"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },
    pollType: {
      type: String,
      enum: {
        values: [
          "maintenance_priority",
          "amenity_selection",
          "community_decision",
          
          "budget_allocation",
          "custom",
        ],
        message: "Invalid poll type",
      },
      required: [true, "Poll type is required"],
      index: true,
    },

    
    options: {
      type: [PollOptionSchema],
      required: [true, "Poll must have at least one option"],
      validate: {
        validator: function (options: any[]) {
          return options.length >= 2 && options.length <= 10;
        },
        message: "Poll must have between 2 and 10 options",
      },
    },

    
    propertyId: {
      type: Schema.Types.ObjectId,
      ref: "Property",
      index: true,
    },
    buildingId: {
      type: Schema.Types.ObjectId,
      ref: "Building", 
      index: true,
    },
    communityId: {
      type: Schema.Types.ObjectId,
      ref: "Community", 
      index: true,
    },

    
    allowedVoters: {
      type: String,
      enum: {
        values: [
          "all_tenants",
          "property_tenants",
          "landlords_only",
          "admin_only",
          "custom",
        ],
        message: "Invalid allowed voters type",
      },
      required: [true, "Allowed voters is required"],
    },
    customVoterIds: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    maxVotesPerUser: {
      type: Number,
      default: 1,
      min: [1, "Max votes per user must be at least 1"],
      max: [10, "Max votes per user cannot exceed 10"],
    },
    allowMultipleSelections: {
      type: Boolean,
      default: false,
    },

    
    status: {
      type: String,
      enum: {
        values: ["draft", "active", "closed", "archived"],
        message: "Invalid poll status",
      },
      default: "draft",
      index: true,
    },
    startDate: {
      type: Date,
    },
    endDate: {
      type: Date,
      validate: {
        validator: function (this: IPollDocument, endDate: Date) {
          if (!endDate) return true;
          if (this.startDate && endDate < this.startDate) {
            return false;
          }
          return endDate > new Date();
        },
        message:
          "End date must be after start date and in the future (if provided)",
      },
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Created by is required"],
      index: true,
    },

    
    totalVotes: {
      type: Number,
      default: 0,
      min: [0, "Total votes cannot be negative"],
    },
    isAnonymous: {
      type: Boolean,
      default: false,
    },
    showResultsBeforeClose: {
      type: Boolean,
      default: false,
    },

    
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    deletedAt: {
      type: Date,
      default: null,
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


PollSchema.index({ propertyId: 1, status: 1 });
PollSchema.index({ createdBy: 1, status: 1 });
PollSchema.index({ status: 1, endDate: 1 });
PollSchema.index({ pollType: 1, status: 1 });
PollSchema.index({ createdAt: -1 });


PollSchema.pre("save", function (next) {
  if (this.allowedVoters === "custom" && (!this.customVoterIds || this.customVoterIds.length === 0)) {
    return next(new Error("customVoterIds is required when allowedVoters is 'custom'"));
  }
  next();
});


PollSchema.pre("save", function (next) {
  if (this.status === "draft" && this.startDate && this.startDate <= new Date()) {
    this.status = "active";
  }
  
  if (this.status === "active" && this.endDate && this.endDate < new Date()) {
    this.status = "closed";
  }
  next();
});

export const Poll =
  models.Poll || model<IPollDocument>("Poll", PollSchema);
export default Poll;


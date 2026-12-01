import { Schema, model, models } from "mongoose";
import { IContent } from "./content.interface";

const ContentItemSchema = new Schema({
  label: { type: String, trim: true },
  value: { type: String, trim: true },
  image: { type: String },
  icon: { type: String },
  description: { type: String },
  order: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  meta: { type: Map, of: Schema.Types.Mixed, default: {} },
});

const ContentSchema = new Schema<IContent>(
  {
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    type: {
      type: String,
      required: true,
      enum: ["navigation", "section", "page"],
    },
    title: { type: String, trim: true },
    subtitle: { type: String, trim: true },
    items: [ContentItemSchema],
    createdBy: { type: String, required: true },
    updatedBy: { type: String, required: true },
  },
  {
    timestamps: true,
  }
);

export const Content = models.Content || model<IContent>("Content", ContentSchema);

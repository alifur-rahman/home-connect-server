import { z } from "zod";

export const CreateBlogSchema = z.object({
  title: z
    .string()
    .min(5, "Title must be at least 5 characters long")
    .max(200, "Title cannot exceed 200 characters")
    .trim(),
  content: z.string().min(1, "Content is required"),
  images: z
    .array(z.string().url("Image must be a valid URL"))
    .optional()
    .default([]),
  tags: z
    .array(z.string().trim())
    .max(10, "Cannot have more than 10 tags")
    .optional()
    .default([]),
  isPublished: z.boolean().optional().default(true),
});

export const UpdateBlogSchema = CreateBlogSchema.partial();

export const BlogFiltersSchema = z
  .object({
    search: z.string().trim().optional(),
    tags: z
      .union([z.string(), z.array(z.string())])
      .transform((val) => (Array.isArray(val) ? val : val.split(",")))
      .optional(),
    page: z
      .string()
      .transform((val) => parseInt(val, 10))
      .default(1),
    limit: z
      .string()
      .transform((val) => parseInt(val, 10))
      .default(10),
    sortBy: z.enum(["createdAt", "views", "title"]).default("createdAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
  })
  .partial();

export const BlogIdSchema = z.object({
  id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid blog ID format"),
});

import { z } from "zod";

export const ContentValidation = {
  createContent: z.object({
    slug: z.string(),
    type: z.enum(["navigation", "section", "page"]),
    title: z.string().optional(),
    subtitle: z.string().optional(),
    items: z.array(z.any()).optional(),
  }),
  updateContent: z.object({
    title: z.string().optional(),
    subtitle: z.string().optional(),
    items: z.array(z.any()).optional(),
  }),
};

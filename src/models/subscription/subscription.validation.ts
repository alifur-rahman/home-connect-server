

import { z } from "zod";


const MongoIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format");


export const CreateSubscriptionSchema = z.object({
  body: z.object({
    bookingId: MongoIdSchema,
  }),
});


export const SubscriptionIdSchema = z.object({
  params: z.object({
    bookingId: MongoIdSchema,
  }),
});


export type CreateSubscriptionInput = z.infer<typeof CreateSubscriptionSchema>;
export type SubscriptionIdParams = z.infer<typeof SubscriptionIdSchema>;


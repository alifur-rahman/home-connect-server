

import { z } from "zod";


const MongoIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format")
  .optional();


const stringToDate = z
  .string()
  .datetime()
  .or(z.date())
  .transform((val) => (typeof val === "string" ? new Date(val) : val))
  .optional();

const stringToInt = z
  .string()
  .transform((val) => parseInt(val, 10))
  .optional();

export const FinancialSummaryFiltersSchema = z.object({
  propertyId: MongoIdSchema,
  startDate: stringToDate,
  endDate: stringToDate,
  months: stringToInt.default(12),
});


export type FinancialSummaryFiltersInput = z.infer<
  typeof FinancialSummaryFiltersSchema
>;


import { z } from "zod";

export const monthlySpendBandSchema = z.enum([
  "under-100",
  "100-500",
  "500-1000",
  "1000-5000",
  "5000-plus",
]);

export const leadSchema = z.object({
  publicId: z.string().uuid(),

  email: z
    .string()
    .trim()
    .max(254)
    .email("Enter a valid email address")
    .toLowerCase(),

  companyName: z
    .string()
    .trim()
    .max(100)
    .optional(),

  role: z
    .string()
    .trim()
    .max(100)
    .optional(),

  monthlySpendBand: monthlySpendBandSchema.optional(),
});

export type LeadInput = z.infer<typeof leadSchema>;

export type LeadIntent =
  | "save-report"
  | "request-call"
  | "price-alert";
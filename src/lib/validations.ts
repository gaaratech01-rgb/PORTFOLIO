import { z } from "zod";

export const projectTypes = ["showcase", "ecommerce", "landing", "webapp", "redesign", "other"] as const;
export const budgets = ["lt500", "500-1500", "1500-3000", "gt3000", "unknown"] as const;

/** Les messages d'erreur sont des clés de traduction (namespace contact.errors). */
export const contactSchema = z.object({
  name: z.string().trim().min(2, "name").max(120, "name"),
  phone: z
    .string()
    .trim()
    .min(6, "phone")
    .max(40, "phone")
    .regex(/^[+()\d\s.-]+$/, "phone")
    .refine((v) => v.replace(/\D/g, "").length >= 6, "phone"),
  projectType: z.enum(projectTypes, { errorMap: () => ({ message: "type" }) }),
  budget: z.enum(budgets, { errorMap: () => ({ message: "budget" }) }),
  message: z.string().trim().min(10, "message").max(5000, "message"),
  // Champ piège anti-spam : doit rester vide
  website: z.string().max(0).optional(),
});

export type ContactInput = z.infer<typeof contactSchema>;

import { z } from "zod";

/**
 * NF-08: Zod validation for mobile profile edit form.
 * Mirrors the web profileUpdateSchema but adapted for mobile form shapes
 * (empty strings for optional fields instead of null/undefined).
 */
export const profileEditSchema = z.object({
  full_name: z.string().min(2, "Name must be at least 2 characters"),
  phone_number: z
    .string()
    .refine((v) => v === "" || v.length >= 10, "Phone number must be at least 10 digits"),
  email: z
    .string()
    .refine((v) => v === "" || z.string().email().safeParse(v).success, "Invalid email address"),
  profile_description: z.string().max(500, "Bio must be at most 500 characters"),
  county_id: z
    .string()
    .uuid()
    .nullable(),
  locality: z.string(),
  whatsapp_number: z
    .string()
    .refine((v) => v === "" || v.length >= 10, "WhatsApp number must be at least 10 digits"),
});

export type ProfileEditInput = z.infer<typeof profileEditSchema>;
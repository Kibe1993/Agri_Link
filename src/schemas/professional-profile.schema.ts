import { z } from "zod";

export const professionalProfileSchema = z.object({
  full_name: z.string().min(1, "Full name is required").max(200),
  phone_number: z.string().min(10, "Valid phone number is required").max(20),
  email: z.string().email("Valid email is required").optional().nullable(),
  county_id: z.string().uuid("Valid county is required"),
  locality: z.string().max(200).optional().nullable(),
  specialisation: z.string().min(1, "Specialisation is required").max(200),
  qualifications: z.string().max(2000).optional().nullable(),
  certifications: z.string().max(2000).optional().nullable(),
  registration_number: z.string().max(100).optional().nullable(),
  years_of_experience: z.number().int().nonnegative().max(80).optional().nullable(),
  service_coverage_areas: z.array(z.string().min(1).max(200)).optional(),
  bio: z.string().max(3000).optional().nullable(),
});

export type ProfessionalProfileInput = z.infer<typeof professionalProfileSchema>;

export const professionalProfileUpdateSchema = professionalProfileSchema.partial().omit({
  full_name: true,
  phone_number: true,
});

export type ProfessionalProfileUpdateInput = z.infer<typeof professionalProfileUpdateSchema>;
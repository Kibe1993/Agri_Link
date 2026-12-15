import { z } from "zod";
import { organisationRoleSchema } from "./organisation-member.schema";

export const invitationStatusSchema = z.enum(["pending", "accepted", "expired", "cancelled"]);

export const createInvitationSchema = z
  .object({
    organisation_id: z.string().uuid(),
    invitee_email: z.string().email().optional().nullable(),
    invitee_profile_id: z.string().uuid().optional().nullable(),
    role: organisationRoleSchema,
    expires_at: z.string().datetime(),
  })
  .refine(
    (data) => data.invitee_email !== null || data.invitee_profile_id !== null,
    { message: "Either invitee_email or invitee_profile_id must be provided" },
  )
  .refine(
    (data) => data.invitee_email !== undefined || data.invitee_profile_id !== undefined,
    { message: "Either invitee_email or invitee_profile_id must be provided" },
  )
  .refine(
    (data) => {
      const expiresAt = new Date(data.expires_at);
      return expiresAt.getTime() > Date.now();
    },
    { message: "expires_at must be in the future" },
  );

export type CreateInvitationInput = z.infer<typeof createInvitationSchema>;

export const acceptInvitationSchema = z.object({
  token: z.string().min(1, "Token is required"),
});

export type AcceptInvitationInput = z.infer<typeof acceptInvitationSchema>;

export const cancelInvitationSchema = z.object({
  invitation_id: z.string().uuid(),
});

export type CancelInvitationInput = z.infer<typeof cancelInvitationSchema>;
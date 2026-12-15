import { z } from "zod";

export const organisationRoleSchema = z.enum([
  "owner",
  "administrator",
  "manager",
  "staff_member",
  "listing_manager",
  "authorised_representative",
]);

export const memberStatusSchema = z.enum(["active", "invited", "removed"]);

export const addMemberSchema = z.object({
  organisation_id: z.string().uuid(),
  profile_id: z.string().uuid(),
  role: organisationRoleSchema,
});

export type AddMemberInput = z.infer<typeof addMemberSchema>;

export const updateMemberRoleSchema = z.object({
  role: organisationRoleSchema,
});

export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;

export const removeMemberSchema = z.object({
  organisation_id: z.string().uuid(),
  profile_id: z.string().uuid(),
});

export type RemoveMemberInput = z.infer<typeof removeMemberSchema>;

export const transferOwnershipSchema = z.object({
  organisation_id: z.string().uuid(),
  new_owner_profile_id: z.string().uuid(),
});

export type TransferOwnershipInput = z.infer<typeof transferOwnershipSchema>;
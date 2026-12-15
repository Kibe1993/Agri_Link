import { getSupabaseAuthenticated } from "@/lib/supabase/authenticated";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { requirePermission } from "@/lib/permissions";
import {
  createVerificationSubmissionSchema,
  updateVerificationSubmissionForCorrectionSchema,
  reviewVerificationSchema,
} from "@/schemas/verification.schema";
import type {
  CreateVerificationSubmissionInput,
  UpdateVerificationSubmissionForCorrectionInput,
  ReviewVerificationInput,
  VerificationSubmissionFilters,
} from "@/schemas/verification.schema";
import type { Database } from "@/types/database.types";
import type { Session } from "@/types/auth.types";
import { AuthorizationError, NotFoundError } from "@/types/auth.types";
import type { Json } from "@/types/database.types";

type VerificationSubmissionInsert = Database["public"]["Tables"]["verification_submission"]["Insert"];
type VerificationSubmissionUpdate = Database["public"]["Tables"]["verification_submission"]["Update"];
type VerificationReviewInsert = Database["public"]["Tables"]["verification_review"]["Insert"];

export type VerificationSubmission = {
  id: string;
  submitted_by_profile_id: string;
  organisation_id: string | null;
  verification_type: string;
  category_id: string | null;
  evidence: Record<string, unknown>;
  evidence_documents: string[];
  status: string;
  submitted_at: string | null;
  reviewed_at: string | null;
  reviewed_by: string | null;
  rejection_reason: string | null;
  corrections_note: string | null;
  created_at: string;
  updated_at: string;
};

export async function createSubmission(
  session: Session,
  input: CreateVerificationSubmissionInput,
): Promise<VerificationSubmission> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const parsed = createVerificationSubmissionSchema.parse(input);

  const supabase = await getSupabaseServiceRole();
  const insertValue: VerificationSubmissionInsert = {
    submitted_by_profile_id: session.profile.id,
    organisation_id: parsed.organisation_id ?? null,
    verification_type: parsed.verification_type,
    category_id: parsed.category_id ?? null,
    evidence: parsed.evidence as unknown as NonNullable<Json>,
    evidence_documents: parsed.evidence_documents,
    status: "draft",
  };

  const { data, error } = await supabase
    .from("verification_submission")
    .insert(insertValue)
    .select("*")
    .single();

  if (error || !data) throw new Error(`Failed to create submission: ${error?.message ?? "unknown"}`);
  return data as VerificationSubmission;
}

export async function submitSubmission(
  session: Session,
  submissionId: string,
): Promise<VerificationSubmission> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseServiceRole();

  const { data: existing } = await supabase
    .from("verification_submission")
    .select("*")
    .eq("id", submissionId)
    .maybeSingle();

  if (!existing) throw new NotFoundError("Submission not found");
  const submission = existing as VerificationSubmission;

  if (submission.submitted_by_profile_id !== session.profile.id) {
    throw new AuthorizationError("You do not own this submission", 403);
  }

  if (submission.status !== "draft" && submission.status !== "resubmitted") {
    throw new AuthorizationError(`Cannot submit from status: ${submission.status}`, 400);
  }

  const updateValue: VerificationSubmissionUpdate = {
    status: "submitted",
    submitted_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("verification_submission")
    .update(updateValue)
    .eq("id", submissionId)
    .select("*")
    .single();

  if (error || !data) throw new Error(`Failed to submit: ${error?.message ?? "unknown"}`);
  return data as VerificationSubmission;
}

export async function updateSubmissionForCorrection(
  session: Session,
  submissionId: string,
  input: UpdateVerificationSubmissionForCorrectionInput,
): Promise<VerificationSubmission> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const parsed = updateVerificationSubmissionForCorrectionSchema.parse(input);

  const supabase = await getSupabaseServiceRole();
  const { data: existing } = await supabase
    .from("verification_submission")
    .select("*")
    .eq("id", submissionId)
    .maybeSingle();

  if (!existing) throw new NotFoundError("Submission not found");
  const submission = existing as VerificationSubmission;

  if (submission.submitted_by_profile_id !== session.profile.id) {
    throw new AuthorizationError("You do not own this submission", 403);
  }

  if (submission.status !== "corrections_required") {
    throw new AuthorizationError(`Cannot update from status: ${submission.status}`, 400);
  }

  const updateValue: VerificationSubmissionUpdate = {
    status: "resubmitted",
  };
  if (parsed.evidence) updateValue.evidence = parsed.evidence as unknown as NonNullable<Json>;
  if (parsed.evidence_documents) updateValue.evidence_documents = parsed.evidence_documents;

  const { data, error } = await supabase
    .from("verification_submission")
    .update(updateValue)
    .eq("id", submissionId)
    .select("*")
    .single();

  if (error || !data) throw new Error(`Failed to update submission: ${error?.message ?? "unknown"}`);
  return data as VerificationSubmission;
}

export async function reviewSubmission(
  session: Session,
  submissionId: string,
  input: ReviewVerificationInput,
): Promise<VerificationSubmission> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  requirePermission(session, "admin:verification:decide");
  const parsed = reviewVerificationSchema.parse(input);

  const supabase = await getSupabaseServiceRole();
  const { data: existing } = await supabase
    .from("verification_submission")
    .select("*")
    .eq("id", submissionId)
    .maybeSingle();

  if (!existing) throw new NotFoundError("Submission not found");
  const submission = existing as VerificationSubmission;

  if (submission.status !== "submitted" && submission.status !== "resubmitted" && submission.status !== "under_review") {
    throw new AuthorizationError(`Cannot review from status: ${submission.status}`, 400);
  }

  const previousStatus = submission.status as Database["public"]["Enums"]["verification_submission_status_enum"];
  let newStatus: Database["public"]["Enums"]["verification_submission_status_enum"];
  let entityVerificationStatus: string;

  switch (parsed.decision) {
    case "approved":
      newStatus = "approved";
      entityVerificationStatus = "verified";
      break;
    case "rejected":
      newStatus = "rejected";
      entityVerificationStatus = "rejected";
      break;
    case "corrections_requested":
      newStatus = "corrections_required";
      entityVerificationStatus = "pending_verification";
      break;
  }

  const reviewInsert: VerificationReviewInsert = {
    submission_id: submissionId,
    reviewer_profile_id: session.profile.id,
    decision: parsed.decision,
    notes: parsed.notes ?? null,
    corrections_note: parsed.corrections_note ?? null,
    previous_status: previousStatus,
    new_status: newStatus,
  };

  const { error: reviewError } = await supabase.from("verification_review").insert(reviewInsert);
  if (reviewError) throw new Error(`Failed to create review record: ${reviewError.message}`);

  const updateValue: VerificationSubmissionUpdate = {
    status: newStatus,
    reviewed_at: new Date().toISOString(),
    reviewed_by: session.profile.id,
    rejection_reason: parsed.decision === "rejected" ? (parsed.notes ?? null) : null,
    corrections_note: parsed.decision === "corrections_requested" ? (parsed.corrections_note ?? null) : null,
  };

  const { data, error } = await supabase
    .from("verification_submission")
    .update(updateValue)
    .eq("id", submissionId)
    .select("*")
    .single();

  if (error || !data) throw new Error(`Failed to update submission: ${error?.message ?? "unknown"}`);

  if (submission.verification_type === "business" || submission.verification_type === "professional") {
    await supabase
      .from("business_profile")
      .update({ verification_status: entityVerificationStatus as Database["public"]["Enums"]["verification_status_enum"] })
      .eq("profile_id", submission.submitted_by_profile_id);
  } else if (submission.verification_type === "institution" && submission.organisation_id) {
    await supabase
      .from("organisation")
      .update({ verification_status: entityVerificationStatus as Database["public"]["Enums"]["verification_status_enum"] })
      .eq("id", submission.organisation_id);
  }

  return data as VerificationSubmission;
}

export async function getSubmissions(
  session: Session,
  filters: VerificationSubmissionFilters,
): Promise<{ submissions: VerificationSubmission[]; total: number }> {
  requirePermission(session, "admin:verification:decide");
  const supabase = await getSupabaseServiceRole();

  let query = supabase
    .from("verification_submission")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((filters.page - 1) * filters.pageSize, filters.page * filters.pageSize - 1);

  if (filters.status) query = query.eq("status", filters.status);
  if (filters.verification_type) query = query.eq("verification_type", filters.verification_type);
  if (filters.organisation_id) query = query.eq("organisation_id", filters.organisation_id);

  const { data, count } = await query;
  return {
    submissions: (data as VerificationSubmission[] | null) ?? [],
    total: count ?? 0,
  };
}

export async function getMySubmissions(session: Session): Promise<VerificationSubmission[]> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseAuthenticated();
  const { data } = await supabase
    .from("verification_submission")
    .select("*")
    .eq("submitted_by_profile_id", session.profile.id)
    .order("created_at", { ascending: false });
  return (data as VerificationSubmission[] | null) ?? [];
}

export async function getSubmissionById(
  session: Session,
  submissionId: string,
): Promise<VerificationSubmission | null> {
  if (!session.profile) throw new AuthorizationError("Profile required", 400);
  const supabase = await getSupabaseAuthenticated();
  const { data } = await supabase
    .from("verification_submission")
    .select("*")
    .eq("id", submissionId)
    .maybeSingle();
  return (data as VerificationSubmission | null) ?? null;
}
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { writeAuditLog } from "@/services/audit.service";
import { requirePermission } from "@/lib/permissions";
import { reviewSubmission, getSubmissions } from "@/services/verification.service";
import type { VerificationSubmission } from "@/services/verification.service";
import type { ReviewVerificationInput, VerificationSubmissionFilters } from "@/schemas/verification.schema";
import type { Session } from "@/types/auth.types";
import type { Database } from "@/types/database.types";

export type VerificationReviewRecord = {
  id: string;
  submission_id: string;
  reviewer_profile_id: string;
  reviewer_name: string | null;
  decision: string;
  notes: string | null;
  corrections_note: string | null;
  previous_status: string;
  new_status: string;
  created_at: string;
};

export type EvidenceRequirement = {
  field: string;
  label: string;
  type: "text" | "document" | "select";
  required: boolean;
  options?: string[];
};

const CATEGORY_EVIDENCE_REQUIREMENTS: Record<string, EvidenceRequirement[]> = {
  business: [
    { field: "business_registration_number", label: "Business registration number", type: "text", required: true },
    { field: "kra_pin", label: "KRA PIN certificate", type: "document", required: true },
    { field: "business_license", label: "Business license", type: "document", required: true },
  ],
  professional: [
    { field: "professional_license_number", label: "Professional license number", type: "text", required: true },
    { field: "license_document", label: "License document", type: "document", required: true },
    { field: "qualification_certificate", label: "Qualification certificate", type: "document", required: true },
  ],
  institution: [
    { field: "registration_certificate", label: "Institution registration certificate", type: "document", required: true },
    { field: "operating_license", label: "Operating license", type: "document", required: true },
    { field: "authorised_person_id", label: "Authorised person ID", type: "document", required: true },
  ],
};

export function getEvidenceRequirements(verificationType: string): EvidenceRequirement[] {
  return CATEGORY_EVIDENCE_REQUIREMENTS[verificationType] ?? [];
}

export async function getPendingSubmissions(
  session: Session,
  filters?: Omit<VerificationSubmissionFilters, "status">,
): Promise<{ submissions: VerificationSubmission[]; total: number }> {
  requirePermission(session, "admin:verification:read");
  return getSubmissions(session, {
    ...filters,
    status: "submitted",
    page: filters?.page ?? 1,
    pageSize: filters?.pageSize ?? 50,
  });
}

export async function reviewSubmissionAdmin(
  session: Session,
  submissionId: string,
  input: ReviewVerificationInput,
): Promise<VerificationSubmission> {
  if (!session.profile) throw new Error("Profile required");
  requirePermission(session, "admin:verification:decide");

  const supabase = await getSupabaseServiceRole();
  const { data: existing } = await supabase
    .from("verification_submission")
    .select("id, status, verification_type, organisation_id, submitted_by_profile_id")
    .eq("id", submissionId)
    .maybeSingle();

  if (!existing) throw new Error("Submission not found");
  const before = existing as { id: string; status: string; verification_type: string; organisation_id: string | null; submitted_by_profile_id: string };

  const result = await reviewSubmission(session, submissionId, input);

  await writeAuditLog({
    admin_clerk_user_id: session.clerkUserId,
    action: `verification_review_${input.decision}`,
    entity_type: "verification_submission",
    entity_id: submissionId,
    before: { status: before.status },
    after: { status: result.status, decision: input.decision },
    reason: input.notes ?? input.corrections_note ?? null,
    details: {
      verification_type: before.verification_type,
      organisation_id: before.organisation_id,
    },
  });

  return result;
}

export async function getVerificationHistory(
  session: Session,
  params: { organisationId?: string; profileId?: string },
): Promise<VerificationReviewRecord[]> {
  requirePermission(session, "admin:verification:read");
  const supabase = await getSupabaseServiceRole();

  let query = supabase
    .from("verification_review")
    .select(
      `
        id,
        submission_id,
        reviewer_profile_id,
        reviewer:reviewer_profile_id ( full_name ),
        decision,
        notes,
        corrections_note,
        previous_status,
        new_status,
        created_at
      `,
    )
    .order("created_at", { ascending: false });

  if (params.organisationId) {
    const { data: submissions } = await supabase
      .from("verification_submission")
      .select("id")
      .eq("organisation_id", params.organisationId);

    if (!submissions || submissions.length === 0) return [];
    const submissionIds = (submissions as Array<{ id: string }>).map((s) => s.id);
    query = query.in("submission_id", submissionIds);
  } else if (params.profileId) {
    const { data: submissions } = await supabase
      .from("verification_submission")
      .select("id")
      .eq("submitted_by_profile_id", params.profileId);

    if (!submissions || submissions.length === 0) return [];
    const submissionIds = (submissions as Array<{ id: string }>).map((s) => s.id);
    query = query.in("submission_id", submissionIds);
  }

  const { data } = await query;
  if (!data) return [];

  return (data as unknown[]).map((row) => {
    const r = row as Record<string, unknown>;
    const reviewer = r.reviewer as { full_name: string | null } | null;
    return {
      id: r.id as string,
      submission_id: r.submission_id as string,
      reviewer_profile_id: r.reviewer_profile_id as string,
      reviewer_name: reviewer?.full_name ?? null,
      decision: r.decision as string,
      notes: r.notes as string | null,
      corrections_note: r.corrections_note as string | null,
      previous_status: r.previous_status as string,
      new_status: r.new_status as string,
      created_at: r.created_at as string,
    };
  });
}

export async function getSubmissionWithDetails(
  session: Session,
  submissionId: string,
): Promise<VerificationSubmission & { reviewer_name: string | null; organisation_name: string | null; submitter_name: string | null }> {
  requirePermission(session, "admin:verification:read");
  const supabase = await getSupabaseServiceRole();

  const { data } = await supabase
    .from("verification_submission")
    .select(
      `
        *,
        submitter:submitted_by_profile_id ( full_name ),
        organisation:organisation_id ( name ),
        reviewer:reviewed_by ( full_name )
      `,
    )
    .eq("id", submissionId)
    .maybeSingle();

  if (!data) throw new Error("Submission not found");

  const r = data as Record<string, unknown>;
  const submitter = r.submitter as { full_name: string | null } | null;
  const organisation = r.organisation as { name: string } | null;
  const reviewer = r.reviewer as { full_name: string | null } | null;

  return {
    ...(r as unknown as VerificationSubmission),
    submitter_name: submitter?.full_name ?? null,
    organisation_name: organisation?.name ?? null,
    reviewer_name: reviewer?.full_name ?? null,
  };
}

export type VerificationStats = {
  pending: number;
  approved: number;
  rejected: number;
  correctionsRequired: number;
  total: number;
};

export async function getVerificationStats(session: Session): Promise<VerificationStats> {
  requirePermission(session, "admin:verification:read");
  const supabase = await getSupabaseServiceRole();

  const [pending, approved, rejected, correctionsRequired, total] = await Promise.all([
    supabase.from("verification_submission").select("id", { count: "exact", head: true }).eq("status", "submitted"),
    supabase.from("verification_submission").select("id", { count: "exact", head: true }).eq("status", "approved"),
    supabase.from("verification_submission").select("id", { count: "exact", head: true }).eq("status", "rejected"),
    supabase.from("verification_submission").select("id", { count: "exact", head: true }).eq("status", "corrections_required"),
    supabase.from("verification_submission").select("id", { count: "exact", head: true }),
  ]);

  return {
    pending: pending.count ?? 0,
    approved: approved.count ?? 0,
    rejected: rejected.count ?? 0,
    correctionsRequired: correctionsRequired.count ?? 0,
    total: total.count ?? 0,
  };
}
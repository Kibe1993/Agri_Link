import { notFound } from "next/navigation";
import { getCategoryTree } from "@/services/category.service";
import { getWorkflow, getAvailableActivities } from "@/services/activity-workflow.service";
import { ActivityWorkflowRenderer } from "@/components/activity-workflow-renderer";
import type { PostingActivity } from "@/types/unified-profile.types";

const VALID_ACTIVITIES = new Set(getAvailableActivities().map((w) => w.activity));

export default async function CreateActivityPage({
  params,
}: {
  params: Promise<{ activity: string }>;
}) {
  const { activity } = await params;
  if (!VALID_ACTIVITIES.has(activity as PostingActivity)) notFound();

  const workflow = getWorkflow(activity as PostingActivity);
  const categories = await getCategoryTree();

  return <ActivityWorkflowRenderer workflow={workflow} categories={categories} />;
}
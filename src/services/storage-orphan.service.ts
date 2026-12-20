import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { getStorageAdapter } from "@/lib/storage/storage-adapter.factory";
import { logInfo, logError } from "@/lib/logger";

type OrphanRow = {
  id: string;
  storage_path: string;
  attempts: number;
  max_attempts: number;
};

export async function enqueueStorageOrphan(params: {
  storagePath: string;
  entityType: string;
  entityId: string;
  provider?: string;
  maxAttempts?: number;
}): Promise<void> {
  const supabase = await getSupabaseServiceRole();
  const { error } = await supabase.from("storage_orphan_queue").insert({
    storage_path: params.storagePath,
    provider: params.provider ?? "cloudinary",
    entity_type: params.entityType,
    entity_id: params.entityId,
    max_attempts: params.maxAttempts ?? 5,
  });
  if (error) {
    logError("storage.orphan.enqueue_failed", {
      storage_path: params.storagePath,
      entity_type: params.entityType,
      entity_id: params.entityId,
      error: error.message,
    });
  }
}

export async function processStorageOrphanQueue(maxBatch = 50): Promise<{
  processed: number;
  resolved: number;
  failed: number;
  exhausted: number;
}> {
  const supabase = await getSupabaseServiceRole();
  const adapter = getStorageAdapter();

  const { data, error } = await supabase
    .from("storage_orphan_queue")
    .select("id, storage_path, attempts, max_attempts")
    .is("resolved_at", null)
    .filter("attempts", "lt", "max_attempts")
    .order("created_at", { ascending: true })
    .limit(maxBatch);

  if (error) throw new Error(`Failed to fetch orphan queue: ${error.message}`);
  if (!data || data.length === 0) {
    return { processed: 0, resolved: 0, failed: 0, exhausted: 0 };
  }

  const rows = data as OrphanRow[];
  let resolved = 0;
  let failed = 0;

  for (const row of rows) {
    try {
      await adapter.deleteAsset(row.storage_path);
      const { error: updateError } = await supabase
        .from("storage_orphan_queue")
        .update({ resolved_at: new Date().toISOString() })
        .eq("id", row.id);
      if (updateError) {
        logError("storage.orphan.resolve_db_failed", {
          orphan_id: row.id,
          storage_path: row.storage_path,
          error: updateError.message,
        });
      }
      resolved++;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      const newAttempts = row.attempts + 1;
      const isExhausted = newAttempts >= row.max_attempts;

      const { error: updateError } = await supabase
        .from("storage_orphan_queue")
        .update({
          attempts: newAttempts,
          last_error: errorMessage.slice(0, 500),
          last_attempt_at: new Date().toISOString(),
        })
        .eq("id", row.id);

      if (updateError) {
        logError("storage.orphan.retry_db_failed", {
          orphan_id: row.id,
          storage_path: row.storage_path,
          error: updateError.message,
        });
      }

      logError("storage.orphan.retry_failed", {
        orphan_id: row.id,
        storage_path: row.storage_path,
        attempt: newAttempts,
        max_attempts: row.max_attempts,
        exhausted: isExhausted,
        error: errorMessage,
      });

      failed++;
    }
  }

  const { count: exhaustedCount } = await supabase
    .from("storage_orphan_queue")
    .select("id", { count: "exact", head: true })
    .is("resolved_at", null)
    .filter("attempts", "gte", "max_attempts");

  const exhausted = exhaustedCount ?? 0;

  logInfo("storage.orphan.batch_completed", {
    processed: rows.length,
    resolved,
    failed,
    exhausted,
  });

  return { processed: rows.length, resolved, failed, exhausted };
}
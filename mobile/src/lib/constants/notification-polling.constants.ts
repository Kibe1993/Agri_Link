/**
 * Named constants for notification polling intervals.
 *
 * Spec: .codeartsdoer/specs/mobile_defects/spec.md §5.9
 * The unread-count endpoint must be polled no more frequently than once per 60 seconds
 * to avoid runaway refetch loops.
 */
export const NOTIFICATION_UNREAD_POLL_INTERVAL_MS = 60_000 as const;
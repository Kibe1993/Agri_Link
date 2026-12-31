/**
 * Canonical create-listing entry route.
 *
 * Spec: .codeartsdoer/specs/mobile_defects/spec.md §5.7
 * All "Post a listing" / "Start selling" / "Post" buttons must route through this
 * gated entry point (which enforces onboarding), not directly to /create/1.
 */
export const CANONICAL_CREATE_ENTRY_ROUTE = "/(tabs)/create" as const;
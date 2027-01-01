/**
 * Create-post schema shim — re-exports the canonical createListingSchema.
 *
 * The local createPostSchema definition has been removed (T3.1). The
 * canonical source is `shared/listing/canonical-schema.ts`.
 *
 * /api/posts/create is now a deprecation alias (T2.4) and will be deleted
 * in Phase 5 (T5.1).
 */
export { createListingSchema as createPostSchema } from "@listing-shared/index";
export type { CreateListingInput as CreatePostInput } from "@listing-shared/index";
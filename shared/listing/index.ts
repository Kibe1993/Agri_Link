/**
 * Barrel export for the shared listing module.
 *
 * Both clients and the backend import from `@listing-shared/index`.
 *
 * @listing-shared/index
 */

export type {
  ListingType,
  PostingActivity,
  PriceType,
  ListingCondition,
  StepId,
  ContactPreferences,
  TypeSpecificValues,
  CanonicalFormState,
} from "./form-types";

export {
  postingActivitySchema,
  listingConditionSchema,
  contactPreferencesSchema,
  createListingSchema,
  updateListingSchema,
} from "./canonical-schema";
export type {
  CreateListingInput,
  UpdateListingInput,
} from "./canonical-schema";

export { buildCanonicalPayload } from "./payload-builder";

export {
  CANONICAL_STEPS,
} from "./step-definitions";
export type { CanonicalStep } from "./step-definitions";

export {
  CANONICAL_FIELDS,
  getFieldsForStep,
} from "./field-definitions";
export type {
  InputType,
  SelectOption,
  CanonicalFieldDef,
} from "./field-definitions";

export {
  TYPE_SPECIFIC_FIELDS,
  QUOTE_ALLOWED_TYPES,
} from "./type-specific-config";
export type { TypeSpecificFieldDef } from "./type-specific-config";

export { LISTING_TYPE_ACTIVITY_MAP } from "./activity-map";
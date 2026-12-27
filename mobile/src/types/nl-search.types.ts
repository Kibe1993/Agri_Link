/** NF-04 fix: Mobile NL search types matching the web API contract. */

export type InterpretedFilters = {
  category?: string;
  subcategory?: string;
  geo_entity_id?: string;
  quantity?: number;
  age_min?: number;
  age_max?: number;
  age_unit?: string;
  weight_min?: number;
  weight_max?: number;
  weight_unit?: string;
  price_min?: number;
  price_max?: number;
  intent?: "search" | "preference" | "hard_constraint";
};

export type NLAmbiguity = {
  field: string;
  matches: { id: string; name: string }[];
};

export type NLInterpretationResult = {
  interpretedFilters: InterpretedFilters;
  confidence: number;
  fallbackUsed: boolean;
  ambiguities: NLAmbiguity[];
};
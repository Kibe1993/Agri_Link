import { getSupabasePublic } from "@/lib/supabase/public";
import { getSupabaseServiceRole } from "@/lib/supabase/service-role";
import { getEnv } from "@/lib/env";
import type { Category } from "@/types/category.types";
import type { GeographicalEntity } from "@/types/geo.types";
import type { NLInterpretationResult, InterpretedFilters, NLAmbiguity } from "@/types/nl-search.types";

const WORD_TO_NUMBER: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, twenty: 20, thirty: 30, forty: 40, fifty: 50, hundred: 100,
};

const SEARCH_INTENT_PATTERNS = /\b(i need|looking for|want to buy|want|buy|seeking|searching for)\b/i;
const PREFERENCE_PATTERNS = /\b(preferably|prefer|ideally|would prefer|if possible)\b/i;
const HARD_CONSTRAINT_PATTERNS = /\b(only|must be|exactly|strictly)\b/i;

const AGE_RANGE_PATTERN = /(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s*(?:to|-|–)\s*(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s*(months?|weeks?|years?|days?)/i;
const QUANTITY_PATTERN = /\b(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|a dozen)\b/i;
const PRICE_RANGE_PATTERN = /(?:kes\s*)?(\d+)\s*(?:to|-|–)\s*(\d+)/i;
const SINGLE_PRICE_PATTERN = /\b(?:under|below|max|up to|less than|cheaper than)\s*(?:kes\s*)?(\d+)\b/i;
const WEIGHT_RANGE_PATTERN = /(\d+)\s*(?:to|-|–)\s*(\d+)\s*(kg|kilograms?|g|grams?)/i;

function wordToNum(word: string): number | null {
  const lower = word.toLowerCase().trim();
  if (lower === "a dozen") return 12;
  if (WORD_TO_NUMBER[lower] != null) return WORD_TO_NUMBER[lower]!;
  const num = Number(lower);
  return Number.isFinite(num) ? num : null;
}

function extractAgeRange(phrase: string): { age_min?: number; age_max?: number; age_unit?: string } {
  const match = phrase.match(AGE_RANGE_PATTERN);
  if (!match) return {};
  const min = wordToNum(match[1]!);
  const max = wordToNum(match[2]!);
  const unit = match[3]!.toLowerCase().replace(/s$/, "");
  if (min == null || max == null) return {};
  return { age_min: Math.min(min, max), age_max: Math.max(min, max), age_unit: unit };
}

function extractQuantity(phrase: string): { quantity?: number } {
  const match = phrase.match(QUANTITY_PATTERN);
  if (!match) return {};
  const num = wordToNum(match[1]!);
  return num != null ? { quantity: num } : {};
}

function extractPriceRange(phrase: string): { price_min?: number; price_max?: number } {
  const rangeMatch = phrase.match(PRICE_RANGE_PATTERN);
  if (rangeMatch) {
    const min = Number(rangeMatch[1]);
    const max = Number(rangeMatch[2]);
    if (Number.isFinite(min) && Number.isFinite(max)) {
      return { price_min: Math.min(min, max), price_max: Math.max(min, max) };
    }
  }

  const singleMatch = phrase.match(SINGLE_PRICE_PATTERN);
  if (singleMatch) {
    const max = Number(singleMatch[1]);
    if (Number.isFinite(max)) {
      return { price_max: max };
    }
  }

  return {};
}

function extractWeightRange(phrase: string): { weight_min?: number; weight_max?: number; weight_unit?: string } {
  const match = phrase.match(WEIGHT_RANGE_PATTERN);
  if (!match) return {};
  const min = Number(match[1]);
  const max = Number(match[2]);
  const unit = match[3]!.toLowerCase().startsWith("kg") ? "kg" : "g";
  if (!Number.isFinite(min) || !Number.isFinite(max)) return {};
  return { weight_min: Math.min(min, max), weight_max: Math.max(min, max), weight_unit: unit };
}

function classifyIntent(phrase: string): "search" | "preference" | "hard_constraint" {
  if (HARD_CONSTRAINT_PATTERNS.test(phrase)) return "hard_constraint";
  if (PREFERENCE_PATTERNS.test(phrase)) return "preference";
  if (SEARCH_INTENT_PATTERNS.test(phrase)) return "search";
  return "search";
}

function lookupCategory(
  phrase: string,
  categories: Category[],
): { categoryId?: string; subcategoryId?: string; confidence: number } {
  const lower = phrase.toLowerCase();
  const tokens = lower.split(/\s+/);

  for (const cat of categories) {
    if (lower.includes(cat.name.toLowerCase()) || lower.includes(cat.slug)) {
      return { categoryId: cat.id, confidence: 0.8 };
    }
  }

  for (const cat of categories) {
    if (cat.parent_id === null) continue;
    for (const token of tokens) {
      if (token.length > 2 && cat.name.toLowerCase().includes(token)) {
        return { subcategoryId: cat.id, categoryId: cat.parent_id, confidence: 0.6 };
      }
    }
  }

  const commonTerms: Record<string, string> = {
    piglets: "pigs", pigs: "pigs", pig: "pigs", boar: "pigs", sow: "pigs",
    calves: "cattle", cattle: "cattle", cows: "cattle", cow: "cattle", bull: "cattle", heifer: "cattle",
    goats: "goats", goat: "goats", kid: "goats",
    sheep: "sheep", lamb: "sheep", ewe: "sheep",
    maize: "maize", corn: "maize",
    beans: "beans",
    potatoes: "potatoes", potato: "potatoes",
    tomatoes: "tomatoes", tomato: "tomatoes",
    onions: "onions", onion: "onions",
    rice: "rice",
    wheat: "wheat",
    barley: "barley",
    sorghum: "sorghum",
    millet: "millet",
    cassava: "cassava",
    sweet_potatoes: "sweet-potatoes", yams: "yams", yam: "yams",
    bananas: "bananas", banana: "bananas",
    avocado: "avocado", avocados: "avocado",
    mango: "mango", mangoes: "mango",
    oranges: "oranges", orange: "oranges",
    sprayers: "sprayers", sprayer: "sprayers",
    tractors: "tractors", tractor: "tractors",
    feed: "feed", fertilizer: "fertilizer",
    seeds: "seeds", seed: "seeds",
    pesticides: "pesticides", pesticide: "pesticides",
    herbicides: "herbicides", herbicide: "herbicides",
    hoes: "hoes", hoe: "hoes",
    machetes: "machetes", machete: "machetes",
    ploughs: "ploughs", plough: "ploughs",
    irrigation: "irrigation",
    poultry: "poultry", chicken: "poultry", chickens: "poultry", hen: "poultry", rooster: "poultry",
    eggs: "eggs", egg: "eggs",
    honey: "honey", bees: "bees", bee: "bees",
    fish: "fish",
  };

  for (const [term, slug] of Object.entries(commonTerms)) {
    if (lower.includes(term)) {
      const cat = categories.find((c) => c.slug === slug || c.slug.includes(slug));
      if (cat) {
        return {
          subcategoryId: cat.parent_id ? cat.id : undefined,
          categoryId: cat.parent_id ?? cat.id,
          confidence: 0.5,
        };
      }
    }
  }

  return { confidence: 0 };
}

function lookupGeo(
  phrase: string,
  geoEntities: GeographicalEntity[],
): { geoEntityId?: string; confidence: number; ambiguities: NLAmbiguity[] } {
  const lower = phrase.toLowerCase();
  const tokens = lower.split(/\s+/);

  const matches: GeographicalEntity[] = [];

  for (const entity of geoEntities) {
    if (lower.includes(entity.name.toLowerCase())) {
      matches.push(entity);
      continue;
    }
    for (const alias of entity.aliases) {
      if (lower.includes(alias.toLowerCase())) {
        matches.push(entity);
        break;
      }
    }
  }

  if (matches.length === 0) {
    for (const token of tokens) {
      if (token.length < 3) continue;
      for (const entity of geoEntities) {
        if (entity.name.toLowerCase().includes(token) && !matches.includes(entity)) {
          matches.push(entity);
        }
      }
    }
  }

  if (matches.length === 0) return { confidence: 0, ambiguities: [] };
  if (matches.length === 1) return { geoEntityId: matches[0]!.id, confidence: 0.7, ambiguities: [] };

  return {
    geoEntityId: matches[0]!.id,
    confidence: 0.4,
    ambiguities: [
      {
        field: "location",
        matches: matches.slice(0, 5).map((m) => ({ id: m.id, name: m.name })),
      },
    ],
  };
}

function parsePhrase(
  phrase: string,
  categories: Category[],
  geoEntities: GeographicalEntity[],
): NLInterpretationResult {
  const filters: InterpretedFilters = {};

  const catResult = lookupCategory(phrase, categories);
  if (catResult.categoryId) filters.category = catResult.categoryId;
  if (catResult.subcategoryId) filters.subcategory = catResult.subcategoryId;

  const geoResult = lookupGeo(phrase, geoEntities);
  if (geoResult.geoEntityId) filters.geo_entity_id = geoResult.geoEntityId;

  const age = extractAgeRange(phrase);
  Object.assign(filters, age);

  const qty = extractQuantity(phrase);
  if (qty.quantity != null && filters.age_min == null) {
    filters.quantity = qty.quantity;
  }

  const price = extractPriceRange(phrase);
  Object.assign(filters, price);

  const weight = extractWeightRange(phrase);
  Object.assign(filters, weight);

  filters.intent = classifyIntent(phrase);

  const confidence = Math.max(
    catResult.confidence,
    geoResult.confidence,
    age.age_min != null ? 0.5 : 0,
    price.price_min != null ? 0.4 : 0,
  );

  const threshold = getEnv().NL_SEARCH_CONFIDENCE_THRESHOLD;
  const fallbackUsed = confidence < threshold;

  return {
    interpretedFilters: filters,
    confidence,
    fallbackUsed,
    ambiguities: geoResult.ambiguities,
  };
}

export async function interpretNaturalLanguage(
  phrase: string,
  buyerProfileId?: string,
): Promise<NLInterpretationResult> {
  const supabase = await getSupabasePublic();

  const [{ data: catData }, { data: geoData }] = await Promise.all([
    supabase.from("category").select("*").eq("is_active", true),
    supabase.from("geographical_entity").select("*").limit(500),
  ]);

  const categories = (catData as Category[] | null) ?? [];
  const geoEntities = (geoData as GeographicalEntity[] | null) ?? [];

  const result = parsePhrase(phrase, categories, geoEntities);

  const serviceRole = await getSupabaseServiceRole();
  await serviceRole.from("nl_search_interpretation").insert({
    buyer_profile_id: buyerProfileId ?? null,
    raw_phrase: phrase,
    interpreted_filters: result.interpretedFilters,
    interpretation_confidence: result.confidence,
    fallback_used: result.fallbackUsed,
  });

  return result;
}
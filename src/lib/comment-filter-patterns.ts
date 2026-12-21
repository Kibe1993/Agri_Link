export type PatternMatch = {
  pattern: string;
  value: string;
};

const PHONE_PATTERN = /(?:\+?254|0)\s*7\d{1}\s*\d{3}\s*\d{3,4}|(?:\+?254|0)\s*1\d{1}\s*\d{3}\s*\d{3,4}/i;
const URL_PATTERN = /https?:\/\/[^\s]+|www\.[^\s]+|[a-z0-9-]+\.(?:com|org|net|ke|co\.ke|io)\b/i;
const CATALOGUE_PATTERN = /(?:i\s+also\s+sell|selling|available\s+for\s+sale|in\s+stock|catalogue|catalog|price\s+list|wholesale|retail\s+price)/i;
const UNRELATED_OFFER_PATTERN = /(?:i\s+(?:also\s+)?(?:sell|offer|provide|supply|have\s+for\s+sale))\s+(?:my\s+)?(?:unrelated|another|other|different|separate)/i;
const CONTACT_SOLICITATION_PATTERN = /(?:contact\s+me|call\s+me|dm\s+me|reach\s+me\s+at|whatsapp\s+me|reach\s+out\s+to\s+me\s+at)/i;
const REPEATED_PRICING_PATTERN = /(?:ksh\s*\d{3,}\s*\/?\s*(?:bag|kg|litre|liter|acre|hour|day|piece|trailer|tonne)\b.*){2,}/i;

export const PROMOTIONAL_PATTERNS: ReadonlyArray<{ name: string; regex: RegExp }> = [
  { name: "unrelated_offer", regex: UNRELATED_OFFER_PATTERN },
  { name: "catalogue", regex: CATALOGUE_PATTERN },
  { name: "contact_solicitation", regex: CONTACT_SOLICITATION_PATTERN },
  { name: "repeated_pricing", regex: REPEATED_PRICING_PATTERN },
];

export const SIGNAL_PATTERNS = {
  phone: PHONE_PATTERN,
  url: URL_PATTERN,
};

export function detectPromotionalPatterns(normalisedBody: string): PatternMatch[] {
  const matches: PatternMatch[] = [];
  for (const { name, regex } of PROMOTIONAL_PATTERNS) {
    const match = normalisedBody.match(regex);
    if (match) {
      matches.push({ pattern: name, value: match[0] });
    }
  }
  return matches;
}

export function detectSignals(normalisedBody: string): { hasPhone: boolean; hasUrl: boolean } {
  return {
    hasPhone: PHONE_PATTERN.test(normalisedBody),
    hasUrl: URL_PATTERN.test(normalisedBody),
  };
}

export function normaliseText(raw: string): string {
  let text = raw;
  try {
    text = decodeURIComponent(text);
  } catch {
    // already decoded
  }
  text = text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/<[^>]*>/g, "")
    .replace(/\s+/g, " ")
    .trim();
  text = text
    .replace(/0\b/g, "o")
    .replace(/1\b/g, "i")
    .replace(/3\b/g, "e")
    .replace(/4\b/g, "a")
    .replace(/5\b/g, "s")
    .replace(/7\b/g, "t");
  return text;
}

export function redactPii(text: string): string {
  return text
    .replace(/(?:\+?254|0)\s*7\d{1}\s*\d{3}\s*\d{3,4}/gi, "[PHONE]")
    .replace(/(?:\+?254|0)\s*1\d{1}\s*\d{3}\s*\d{3,4}/gi, "[PHONE]")
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[EMAIL]")
    .replace(/https?:\/\/[^\s]+/gi, "[URL]")
    .replace(/www\.[^\s]+/gi, "[URL]");
}

export function computeBodyHash(text: string): string {
  const { createHash } = require("node:crypto") as typeof import("node:crypto");
  return createHash("sha256").update(text).digest("hex");
}
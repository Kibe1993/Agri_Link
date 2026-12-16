const CATEGORY_IMAGE_MAP: Readonly<Record<string, string>> = {
  "crops-produce": "/crop-produce.jpg",
  "livestock": "/livestock.webp",
  "poultry": "/poultry.jpg",
  "dairy-animal-products": "/dairy-animal-products.jpeg",
  "equipment-machinery": "/farm-equipment-machinery.jpg",
  "agricultural-inputs": "/agricultural-inputs.png",
};

const FALLBACK_IMAGES: readonly string[] = [
  "/crop-produce.jpg",
  "/livestock.webp",
  "/poultry.jpg",
  "/dairy-animal-products.jpeg",
  "/farm-equipment-machinery.jpg",
  "/agricultural-inputs.png",
];

export function getCategoryImage(slug: string | null | undefined): string | null {
  if (!slug) return null;
  return CATEGORY_IMAGE_MAP[slug] ?? null;
}

export function getFallbackImageByIndex(index: number): string {
  return FALLBACK_IMAGES[index % FALLBACK_IMAGES.length]!;
}

export function getFallbackImageBySlug(slug: string | null | undefined, index: number): string {
  const mapped = getCategoryImage(slug);
  if (mapped) return mapped;
  return getFallbackImageByIndex(index);
}
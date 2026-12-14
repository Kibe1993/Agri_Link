export type GeoEntityType = "country" | "region" | "county" | "constituency" | "sub_county" | "ward" | "locality";

export type GeographicalEntity = {
  id: string;
  entity_type: GeoEntityType;
  name: string;
  slug: string;
  parent_id: string | null;
  geo_point: string | null;
  is_verified: boolean;
  aliases: string[];
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type GeoHierarchyNode = GeographicalEntity & {
  children: GeoHierarchyNode[];
};

export type RadiusOption = {
  value: number | null;
  label: string;
};

export const RADIUS_OPTIONS: RadiusOption[] = [
  { value: 5, label: "5 km" },
  { value: 10, label: "10 km" },
  { value: 25, label: "25 km" },
  { value: 50, label: "50 km" },
  { value: 100, label: "100 km" },
  { value: null, label: "Nationwide" },
];
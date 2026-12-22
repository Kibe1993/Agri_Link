import * as Location from "expo-location";
import type { SearchPreferences } from "@/types/search.types";

export interface GeoPermissionResult {
  granted: boolean;
  coords?: { lat: number; lng: number };
  error?: string;
}

export async function requestLocationPermission(): Promise<GeoPermissionResult> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      return { granted: false, error: "Location permission denied" };
    }
    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return {
      granted: true,
      coords: {
        lat: location.coords.latitude,
        lng: location.coords.longitude,
      },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to get location";
    return { granted: false, error: message };
  }
}

export async function getLocationPreferences(radiusKm: number | null): Promise<SearchPreferences | null> {
  if (!radiusKm) return null;
  const result = await requestLocationPermission();
  if (!result.granted || !result.coords) return null;
  return {
    radius_km: radiusKm,
    lat: result.coords.lat,
    lng: result.coords.lng,
  };
}
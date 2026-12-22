import { Placeholder } from "@/components/primitives/placeholder";
import { useLocalSearchParams } from "expo-router";

export default function ListingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Placeholder title="Listing Detail" subtitle={`ID: ${id}`} />;
}
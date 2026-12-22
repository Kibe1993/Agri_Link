import { Placeholder } from "@/components/primitives/placeholder";
import { useLocalSearchParams } from "expo-router";

export default function EditListingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <Placeholder title="Edit Listing" subtitle={`ID: ${id}`} />;
}
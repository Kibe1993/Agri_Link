import { StyleSheet, View, Text, Pressable, Image, ScrollView, Alert } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { colors, spacing, typography, radius, layout } from "@/styles/tokens";
import { Camera, Image as ImageIcon, X } from "lucide-react-native";

type Props = {
  uris: string[];
  onChange: (uris: string[]) => void;
};

export function MediaStep({ uris, onChange }: Props) {
  const pickFromGallery = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        quality: 0.8,
      });
      if (!result.canceled) {
        const newUris = result.assets.map((a) => a.uri);
        onChange([...uris, ...newUris]);
      }
    } catch {
      Alert.alert("Error", "Could not pick images from gallery");
    }
  };

  const takePhoto = async () => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Permission needed", "Camera access is required to take photos");
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
      });
      if (!result.canceled && result.assets[0]) {
        onChange([...uris, result.assets[0].uri]);
      }
    } catch {
      Alert.alert("Error", "Could not take photo");
    }
  };

  const removeImage = (uri: string) => {
    onChange(uris.filter((u) => u !== uri));
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Photos</Text>
      <Text style={styles.subtitle}>Add up to 8 photos. The first photo is the cover.</Text>

      <View style={styles.actionRow}>
        <Pressable style={styles.actionButton} onPress={pickFromGallery}>
          <ImageIcon size={24} color={colors.primary} />
          <Text style={styles.actionLabel}>Gallery</Text>
        </Pressable>
        <Pressable style={styles.actionButton} onPress={takePhoto}>
          <Camera size={24} color={colors.primary} />
          <Text style={styles.actionLabel}>Camera</Text>
        </Pressable>
      </View>

      {uris.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.previewScroll}>
          <View style={styles.previewRow}>
            {uris.map((uri, index) => (
              <View key={uri} style={styles.previewWrapper}>
                <Image source={{ uri }} style={styles.previewImage} />
                {index === 0 ? <Text style={styles.coverBadge}>Cover</Text> : null}
                <Pressable style={styles.removeButton} onPress={() => removeImage(uri)}>
                  <X size={16} color={colors.surface} />
                </Pressable>
              </View>
            ))}
          </View>
        </ScrollView>
      ) : (
        <View style={styles.emptyState}>
          <ImageIcon size={40} color={colors.textSecondary} />
          <Text style={styles.emptyText}>No photos selected yet</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing[3] },
  title: { fontSize: typography.cardHeading, fontWeight: "700", color: colors.text },
  subtitle: { fontSize: typography.bodySm, color: colors.textSecondary },
  actionRow: { flexDirection: "row", gap: spacing[3] },
  actionButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[1],
    padding: spacing[3],
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    minHeight: layout.touchTargetMin,
  },
  actionLabel: { fontSize: typography.bodySm, fontWeight: "600", color: colors.primary },
  previewScroll: { flexGrow: 0 },
  previewRow: { flexDirection: "row", gap: spacing[2] },
  previewWrapper: { position: "relative" },
  previewImage: { width: 120, height: 120, borderRadius: radius.md },
  coverBadge: {
    position: "absolute",
    top: 4,
    left: 4,
    fontSize: typography.metadata,
    fontWeight: "700",
    color: colors.surface,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing[1],
    paddingVertical: 2,
    borderRadius: radius.sm,
    overflow: "hidden",
  },
  removeButton: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: radius.pill,
    backgroundColor: colors.error,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[2],
    padding: spacing[6],
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderStyle: "dashed",
  },
  emptyText: { fontSize: typography.bodySm, color: colors.textSecondary },
});
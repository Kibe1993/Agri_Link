import { useState, useCallback, useEffect } from "react";
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  ScrollView,
  Image,
  Pressable,
  Alert,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useUser } from "@clerk/expo";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useMyProfile, useUpdateMyProfile } from "@/lib/query/hooks/use-profile";
import { useCounties } from "@/lib/query/hooks/use-counties";
import { useSessionRestore } from "@/lib/clerk/use-session-restore";
import { isAdminRole } from "@/lib/clerk/onboarding-gate";
import { SelectPicker } from "@/components/create/select-picker";
import { Button } from "@/components/primitives/button";
import { LoadingState, ErrorState } from "@/components/primitives/states";
import { pickFromGallery } from "@/lib/device/media-picker";
import { uploadProfileImage } from "@/services/profile.service";
import { Camera } from "lucide-react-native";
import { spacing, typography, radius, layout, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { profileEditSchema, type ProfileEditInput } from "@/schemas/profile-edit.schema";
import type { County } from "@/types/auth.types";

type FormValues = ProfileEditInput;

export default function ProfileEditScreen() {
  const colors = useColors();
  const styles = createStyles(colors);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useUser();
  const session = useSessionRestore();
  const queryClient = useQueryClient();
  const userId = user?.id ?? null;
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const { data: profile, isLoading, isError, error } = useMyProfile(userId);
  const { data: counties = [] } = useCounties();
  const updateMutation = useUpdateMyProfile(userId);

  const { control, handleSubmit, reset, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(profileEditSchema),
    defaultValues: {
      full_name: "",
      phone_number: "",
      email: "",
      profile_description: "",
      county_id: null,
      locality: "",
      whatsapp_number: "",
    },
  });

  useEffect(() => {
    if (profile) {
      reset({
        full_name: profile.full_name ?? "",
        phone_number: profile.phone_number ?? "",
        email: profile.email ?? user?.primaryEmailAddress?.emailAddress ?? "",
        profile_description: profile.profile_description ?? "",
        county_id: profile.county_id ?? null,
        locality: profile.locality ?? "",
        whatsapp_number: profile.whatsapp_number ?? "",
      });
    }
  }, [profile, user, reset]);

  const handleSave = useCallback(
    (values: FormValues) => {
      updateMutation.mutate(values, {
        onSuccess: () => {
          Alert.alert("Saved", "Your profile has been updated.");
          router.back();
        },
        onError: (err: Error) => {
          Alert.alert("Error", err.message);
        },
      });
    },
    [updateMutation, router],
  );

  const handlePickProfileImage = useCallback(async () => {
    const result = await pickFromGallery(1);
    if (!result.ok) {
      Alert.alert("Error", result.error?.message ?? "Could not pick image");
      return;
    }
    if (result.media.length === 0) return;
    const media = result.media[0];
    if (!media) return;

    setIsUploadingImage(true);
    const uploadResult = await uploadProfileImage(
      media.uri,
      media.metadata.filename,
      media.metadata.mimeType,
    );
    setIsUploadingImage(false);

    if (uploadResult.ok && uploadResult.data) {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      Alert.alert("Success", "Profile photo updated.");
    } else {
      Alert.alert("Error", uploadResult.error?.message ?? "Failed to upload image");
    }
  }, [queryClient]);

  if (session.state === "loading" || isLoading) {
    return (
      <View style={styles.container}>
        <LoadingState label="Loading profile..." />
      </View>
    );
  }

  if (isError || !profile) {
    return (
      <View style={styles.container}>
        <ErrorState title="Failed to load profile" message={error?.message} />
      </View>
    );
  }

  const displayName = profile.full_name ?? user?.fullName ?? "User";
  const initials = displayName.charAt(0).toUpperCase();
  const isAdmin = isAdminRole(session.role);
  const countyOptions = (counties as County[]).map((c) => ({ value: c.id, label: c.name }));

  return (
    <ScrollView style={styles.container} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing[4] }]}>
      <View style={styles.header}>
        <View style={styles.avatarContainer}>
          {profile.profile_image_url ? (
            <Image
              source={{ uri: profile.profile_image_url }}
              style={styles.avatar}
            />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
          )}
          <Pressable
            style={styles.cameraButton}
            onPress={handlePickProfileImage}
            disabled={isUploadingImage}
            hitSlop={8}
          >
            {isUploadingImage ? (
              <ActivityIndicator size="small" color={colors.surface} />
            ) : (
              <Camera size={16} color={colors.surface} />
            )}
          </Pressable>
        </View>
        <Text style={styles.name}>{displayName}</Text>
        <Pressable onPress={handlePickProfileImage} disabled={isUploadingImage}>
          <Text style={styles.changePhotoText}>
            {isUploadingImage ? "Uploading..." : "Change photo"}
          </Text>
        </Pressable>
        {isAdmin ? (
          <Text style={styles.adminLabel}>Administrator</Text>
        ) : (
          <Text style={styles.roleLabel}>
            {profile.account_type ? profile.account_type.replace(/_/g, " ") : "Member"}
          </Text>
        )}
      </View>

      <View style={styles.form}>
        <View style={styles.field}>
          <Text style={styles.label}>Full name *</Text>
          <Controller
            control={control}
            name="full_name"
            render={({ field: { value, onChange }, fieldState: { error } }) => (
              <>
                <TextInput
                  style={styles.input}
                  value={value}
                  onChangeText={onChange}
                  placeholder="Your full name"
                  placeholderTextColor={colors.textSecondary}
                />
                {error ? <Text style={styles.errorText}>{error.message}</Text> : null}
              </>
            )}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Phone number</Text>
          <Controller
            control={control}
            name="phone_number"
            render={({ field: { value, onChange }, fieldState: { error } }) => (
              <>
                <TextInput
                  style={styles.input}
                  value={value}
                  onChangeText={onChange}
                  placeholder="0712345678"
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="phone-pad"
                />
                {error ? <Text style={styles.errorText}>{error.message}</Text> : null}
              </>
            )}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Email</Text>
          <Controller
            control={control}
            name="email"
            render={({ field: { value, onChange }, fieldState: { error } }) => (
              <>
                <TextInput
                  style={styles.input}
                  value={value}
                  onChangeText={onChange}
                  placeholder="you@example.com"
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                {error ? <Text style={styles.errorText}>{error.message}</Text> : null}
              </>
            )}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Bio</Text>
          <Controller
            control={control}
            name="profile_description"
            render={({ field: { value, onChange }, fieldState: { error } }) => (
              <>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={value}
                  onChangeText={onChange}
                  placeholder="Tell others about yourself..."
                  placeholderTextColor={colors.textSecondary}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
                {error ? <Text style={styles.errorText}>{error.message}</Text> : null}
              </>
            )}
          />
        </View>

        <Controller
          control={control}
          name="county_id"
          render={({ field: { value, onChange } }) => (
            <SelectPicker
              label="County"
              value={value}
              options={countyOptions}
              onChange={onChange}
              searchable
            />
          )}
        />

        <View style={styles.field}>
          <Text style={styles.label}>Locality</Text>
          <Controller
            control={control}
            name="locality"
            render={({ field: { value, onChange } }) => (
              <TextInput
                style={styles.input}
                value={value}
                onChangeText={onChange}
                placeholder="e.g. Karatina"
                placeholderTextColor={colors.textSecondary}
              />
            )}
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>WhatsApp number</Text>
          <Controller
            control={control}
            name="whatsapp_number"
            render={({ field: { value, onChange }, fieldState: { error } }) => (
              <>
                <TextInput
                  style={styles.input}
                  value={value}
                  onChangeText={onChange}
                  placeholder="0712345678"
                  placeholderTextColor={colors.textSecondary}
                  keyboardType="phone-pad"
                />
                {error ? <Text style={styles.errorText}>{error.message}</Text> : null}
              </>
            )}
          />
        </View>
      </View>

      <Button
        label={updateMutation.isPending ? "Saving..." : "Save changes"}
        onPress={handleSubmit(handleSave)}
        disabled={updateMutation.isPending}
        fullWidth
        style={{ marginTop: spacing[4] }}
      />
    </ScrollView>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { flex: 1, backgroundColor: c.ivory },
  content: { padding: spacing[4], paddingBottom: spacing[8], gap: spacing[5] },
  header: { alignItems: "center", gap: spacing[2], paddingBottom: spacing[3] },
  avatarContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    overflow: "hidden",
    marginBottom: spacing[2],
  },
  avatar: { width: 96, height: 96, resizeMode: "cover" },
  cameraButton: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: c.primary,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: c.surface,
  },
  changePhotoText: {
    fontSize: typography.bodySm,
    color: c.primary,
    fontWeight: "600",
  },
  avatarFallback: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: c.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 36, fontWeight: "700", color: c.surface },
  name: { fontSize: typography.cardHeading, fontWeight: "700", color: c.text },
  roleLabel: { fontSize: typography.bodySm, color: c.textSecondary },
  adminLabel: { fontSize: typography.bodySm, color: c.primary, fontWeight: "600" },
  form: { gap: spacing[4] },
  field: { gap: spacing[2] },
  label: { fontSize: typography.bodySm, fontWeight: "600", color: c.textSecondary },
  input: {
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    fontSize: typography.body,
    color: c.text,
    backgroundColor: c.surface,
    minHeight: 48,
  },
  textArea: { minHeight: 100, textAlignVertical: "top" },
  errorText: { fontSize: typography.metadata, color: c.error, marginTop: 2 },
});
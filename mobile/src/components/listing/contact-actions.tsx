import { StyleSheet, View, Text, Pressable, Alert } from "react-native";
import { useCallback } from "react";
import { spacing, typography, radius, layout, type ColorTokens } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { Phone, MessageCircle, Info } from "lucide-react-native";
import { useContactSeller } from "@/lib/query/hooks/use-contact";
import { openDialer, openWhatsApp } from "@/lib/device/contact-launcher";
import type { ContactPreferences } from "@/types/listing.types";

interface ContactActionsProps {
  listingId: string;
  contactPreferences: ContactPreferences | null | undefined;
  sellerPhone: string | null | undefined;
  disabled?: boolean;
}

export function ContactActions({
  listingId,
  contactPreferences,
  sellerPhone,
  disabled,
}: ContactActionsProps) {
  const colors = useColors();
  const styles = createStyles(colors);
  const contactMutation = useContactSeller();

  const telephoneEnabled = contactPreferences?.telephone === true;
  const whatsappEnabled = contactPreferences?.whatsapp === true;
  const hasAnyChannel = telephoneEnabled || whatsappEnabled;

  const handleContact = useCallback(
    async (method: "telephone" | "whatsapp") => {
      contactMutation.mutate({ listingId, contactMethod: method });
      const phone = sellerPhone ?? null;
      if (!phone) {
        Alert.alert(
          "Contact recorded",
          "The seller will be notified of your interest. Phone number is not available for direct dialing.",
        );
        return;
      }
      if (method === "telephone") {
        const opened = await openDialer(phone);
        if (!opened) {
          Alert.alert("Unable to open dialer", `Call the seller at ${phone}`);
        }
      } else {
        const opened = await openWhatsApp(phone);
        if (!opened) {
          Alert.alert("Unable to open WhatsApp", `Message the seller at ${phone}`);
        }
      }
    },
    [contactMutation, listingId, sellerPhone],
  );

  if (!hasAnyChannel) {
    return (
      <View style={styles.container}>
        <View style={styles.unavailable}>
          <Info size={18} color={colors.textSecondary} />
          <Text style={styles.unavailableText}>Seller has not enabled contact</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Contact seller</Text>
      <View style={styles.buttonRow}>
        {telephoneEnabled ? (
          <Pressable
            style={[styles.button, styles.callButton]}
            onPress={() => handleContact("telephone")}
            disabled={disabled || contactMutation.isPending}
          >
            <Phone size={18} color={colors.surface} />
            <Text style={styles.buttonText}>Call</Text>
          </Pressable>
        ) : null}
        {whatsappEnabled ? (
          <Pressable
            style={[styles.button, styles.whatsappButton]}
            onPress={() => handleContact("whatsapp")}
            disabled={disabled || contactMutation.isPending}
          >
            <MessageCircle size={18} color={colors.surface} />
            <Text style={styles.buttonText}>WhatsApp</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const createStyles = (c: ColorTokens) => StyleSheet.create({
  container: { gap: spacing[2] },
  label: {
    fontSize: typography.bodySm,
    fontWeight: "600",
    color: c.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  buttonRow: { flexDirection: "row", gap: spacing[3] },
  button: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[2],
    paddingVertical: spacing[3],
    borderRadius: radius.md,
    minHeight: layout.touchTargetMin,
  },
  callButton: { backgroundColor: c.primary },
  whatsappButton: { backgroundColor: "#25D366" },
  buttonText: { fontSize: typography.body, fontWeight: "600", color: c.surface },
  unavailable: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[2],
    padding: spacing[3],
    backgroundColor: c.secondaryLight,
    borderRadius: radius.md,
  },
  unavailableText: { fontSize: typography.bodySm, color: c.textSecondary },
});
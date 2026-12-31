import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { StyleSheet, View } from "react-native";
import { useEffect } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ThemeProvider, useTheme } from "@/styles/theme-context";
import { ClerkAuthProvider } from "@/lib/clerk/clerk-provider";
import { ApiAuthBridge } from "@/lib/clerk/api-auth-bridge";
import { queryClient } from "@/lib/query/query-client";
import { useDeepLinkHandler } from "@/lib/device/deep-linking";
import { initCrashReporting } from "@/lib/device/crash-reporting";
import { usePushNotificationListener } from "@/lib/device/push-listener";
import { useOnlineStatus } from "@/lib/device/use-online-status";
import { loadFonts } from "@/lib/load-fonts";
import { OfflineBanner } from "@/components/primitives/offline-banner";
import { ErrorBoundary } from "@/components/primitives/error-boundary";

// NF-13 fix: Subscribe to OS deep link events at the root level.
// This component renders nothing — it just sets up the event listener.
function DeepLinkListener() {
  useDeepLinkHandler();
  return null;
}

// NF-12 fix: Initialize crash reporting at the root level.
function CrashReportingInit() {
  useEffect(() => {
    initCrashReporting();
  }, []);
  return null;
}

// Push notification listener: sets up Android channel + handles taps.
function PushNotificationListener() {
  usePushNotificationListener();
  return null;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});

export default function RootLayout() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}

function AppContent() {
  const { colors: themeColors } = useTheme();
  const isOnline = useOnlineStatus();

  // Load custom fonts (Playfair + Poppins) once at startup.
  // Fire-and-forget: components render with system-font fallback until resolved.
  useEffect(() => {
    void loadFonts();
  }, []);

  return (
    <SafeAreaProvider>
    <ClerkAuthProvider>
      <ApiAuthBridge />
      <QueryClientProvider client={queryClient}>
        <View style={[styles.container, { backgroundColor: themeColors.ink }]}>
          <StatusBar style={themeColors.ink === "#0B1F18" ? "light" : "dark"} />
          <OfflineBanner visible={!isOnline} />
          <CrashReportingInit />
          <DeepLinkListener />
          <PushNotificationListener />
      <ErrorBoundary>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: themeColors.ink },
          headerTintColor: themeColors.citron,
          headerTitleStyle: { fontWeight: "600", color: themeColors.bone },
          contentStyle: { backgroundColor: themeColors.ink },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="+not-found" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(onboarding)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="listing/[id]"
          options={{ title: "Listing", headerBackTitle: "Back" }}
        />
        <Stack.Screen
          name="category/[slug]"
          options={{ headerBackTitle: "Back" }}
        />
        <Stack.Screen
          name="search-filters"
          options={{ title: "Filters", presentation: "modal" }}
        />
        <Stack.Screen
          name="create/[step]"
          options={{ title: "Create Listing", headerShown: false }}
        />
        <Stack.Screen
          name="create/publish"
          options={{ title: "Publish", headerBackTitle: "Back" }}
        />
        <Stack.Screen
          name="profile/edit"
          options={{ title: "Edit Profile", headerBackTitle: "Back" }}
        />
        <Stack.Screen
          name="profile/listings"
          options={{ title: "My Listings", headerBackTitle: "Back" }}
        />
        <Stack.Screen
          name="profile/listings/[id]/edit"
          options={{ title: "Edit Listing", headerBackTitle: "Back" }}
        />
        <Stack.Screen
          name="profile/credits"
          options={{ title: "Credits", headerBackTitle: "Back" }}
        />
        <Stack.Screen
          name="profile/credits/purchase"
          options={{ title: "Buy Credits", headerBackTitle: "Back" }}
        />
        <Stack.Screen
          name="profile/payments"
          options={{ title: "Payment History", headerBackTitle: "Back" }}
        />
        <Stack.Screen
          name="profile/saved"
          options={{ title: "Saved Listings", headerBackTitle: "Back" }}
        />
        <Stack.Screen
          name="profile/settings"
          options={{ title: "Settings", headerBackTitle: "Back" }}
        />
        <Stack.Screen
          name="profile/settings/delete"
          options={{ title: "Delete Account", presentation: "modal" }}
        />
      </Stack>
      </ErrorBoundary>
      </View>
      </QueryClientProvider>
    </ClerkAuthProvider>
    </SafeAreaProvider>
  );
}
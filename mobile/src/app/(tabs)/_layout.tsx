import { Tabs } from "expo-router";
import { Home, Search, Store, PlusCircle, Bell, User } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { layout } from "@/styles/tokens";
import { useColors } from "@/styles/theme-context";
import { useAuth } from "@clerk/expo";
import { useUnreadNotificationCount } from "@/lib/query/hooks/use-notifications";

/**
 * Tab layout with floating dock-style tab bar.
 *
 * The tab bar is styled as a floating rounded bar with dark dock background
 * and citron active tint. Safe-area bottom inset is applied so the bar is
 * never hidden behind the Android navigation buttons.
 *
 * Notification badge: unread count fetched via TanStack Query (30s refetch)
 * and shown as a tabBarBadge on the Alerts tab when user is signed in.
 */
export default function TabLayout() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const dockBottom = insets.bottom > 0 ? insets.bottom + 4 : 24;
  const { isLoaded, isSignedIn } = useAuth();
  const unreadQuery = useUnreadNotificationCount(isLoaded && isSignedIn);
  const unreadCount = isSignedIn ? (unreadQuery.data?.count ?? 0) : 0;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.citron,
        tabBarInactiveTintColor: colors.bone46,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          position: "absolute",
          left: 16,
          right: 16,
          bottom: dockBottom,
          height: layout.bottomNavHeight,
          borderRadius: 22,
          backgroundColor: colors.dock,
          borderWidth: 1,
          borderColor: colors.bone11,
          borderTopWidth: 0,
          paddingHorizontal: 7,
          paddingTop: 0,
          paddingBottom: 0,
          shadowColor: "#000",
          shadowOpacity: 0.28,
          shadowRadius: 22,
          shadowOffset: { width: 0, height: 18 },
          elevation: 18,
        },
        tabBarLabelStyle: {
          fontSize: 8.5,
          fontWeight: "500",
          letterSpacing: 0.68,
          textTransform: "uppercase",
          marginTop: 2,
        },
        tabBarItemStyle: {
          paddingVertical: 4,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => <Home color={color} size={size} strokeWidth={1.7} />,
        }}
      />
      <Tabs.Screen
        name="search"
        options={{
          title: "Search",
          tabBarIcon: ({ color, size }) => <Search color={color} size={size} strokeWidth={1.7} />,
        }}
      />
      <Tabs.Screen
        name="marketplace"
        options={{
          title: "Market",
          tabBarIcon: ({ color, size }) => <Store color={color} size={size} strokeWidth={1.7} />,
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: "Create",
          tabBarIcon: ({ color, size }) => <PlusCircle color={color} size={size} strokeWidth={1.7} />,
        }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: "Alerts",
          tabBarIcon: ({ color, size }) => <Bell color={color} size={size} strokeWidth={1.7} />,
          tabBarBadge: unreadCount > 0 ? unreadCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: colors.citron,
            color: colors.ink,
            fontSize: 10,
            fontWeight: "700",
            minWidth: 18,
            minHeight: 18,
            borderRadius: 9,
          },
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, size }) => <User color={color} size={size} strokeWidth={1.7} />,
        }}
      />
    </Tabs>
  );
}
import React, { createContext, useContext, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { ActiveRole, ProfileResponse } from "../api/identity";
import { StaySummary, VehicleSummary } from "../api/marketplace";
import { stitchColors, stitchTypography } from "../theme/stitch";
import { HomeScreen } from "./HomeScreen";
import { ExploreScreen } from "./ExploreScreen";
import { StayDetailScreen } from "./StayDetailScreen";
import { RentalBookingScreen } from "./RentalBookingScreen";
import { CheckoutScreen } from "./CheckoutScreen";
import { TripsScreen } from "./TripsScreen";
import { AskMeScreen } from "./AskMeScreen";
import { ProfileScreen } from "./ProfileScreen";
import { WishlistScreen } from "./WishlistScreen";

export type TabKey = "explore" | "askme" | "wishlist" | "trips" | "profile";
type Route =
  | { screen: "Home" }
  | { screen: "Explore"; params: { slug: string; checkInDate?: string; checkOutDate?: string; guestsCount?: number } }
  | { screen: "StayDetail"; params: { slug: string; checkInDate?: string; checkOutDate?: string; guestsCount?: number } }
  | { screen: "RentalBooking"; params: { vehicle?: VehicleSummary; pickupDate?: string; returnDate?: string } }
  | { screen: "Checkout"; params: { stay?: StaySummary; checkInDate?: string; checkOutDate?: string; guestsCount?: number } };
type NavigateArgs =
  | ["Home"]
  | ["Explore", { slug: string; checkInDate?: string; checkOutDate?: string; guestsCount?: number }]
  | ["StayDetail", { slug: string; checkInDate?: string; checkOutDate?: string; guestsCount?: number }]
  | ["RentalBooking", { vehicle?: VehicleSummary; pickupDate?: string; returnDate?: string }]
  | ["Checkout", { stay?: StaySummary; checkInDate?: string; checkOutDate?: string; guestsCount?: number }];

interface NavigationValue {
  navigate: (...args: NavigateArgs) => void;
  goBack: () => void;
  selectTab: (tab: TabKey) => void;
}

export const NavigationContext = createContext<NavigationValue>({
  navigate: () => undefined,
  goBack: () => undefined,
  selectTab: () => undefined,
});

export const useAppNavigation = () => useContext(NavigationContext);

export function TabsShell({
  profile,
  activeRole,
  onChangeRole,
  accessToken,
  onOpenAuth,
  onSignOut,
  onRetryProfile,
}: {
  profile: ProfileResponse | null;
  activeRole: ActiveRole;
  onChangeRole: (role: ActiveRole) => void;
  accessToken: string | null;
  onOpenAuth: () => void;
  onSignOut: () => Promise<void>;
  onRetryProfile: () => void;
}) {
  const [tab, setTab] = useState<TabKey>("explore");
  const [screenStack, setScreenStack] = useState<Route[]>([{ screen: "Home" }]);
  const currentRoute = screenStack[screenStack.length - 1];
  const isRootTab = screenStack.length === 1;

  const navigate: NavigationValue["navigate"] = (...args) => {
    let route: Route;
    switch (args[0]) {
      case "Home":
        route = { screen: "Home" };
        break;
      case "Explore":
        route = { screen: "Explore", params: args[1] };
        break;
      case "StayDetail":
        route = { screen: "StayDetail", params: args[1] };
        break;
      case "RentalBooking":
        route = { screen: "RentalBooking", params: args[1] };
        break;
      case "Checkout":
        route = { screen: "Checkout", params: args[1] };
        break;
    }
    setTab("explore");
    setScreenStack((stack) => [...stack, route]);
  };

  const goBack = () => {
    setScreenStack((stack) => (stack.length > 1 ? stack.slice(0, -1) : stack));
  };

  const selectTab = (nextTab: TabKey) => {
    setTab(nextTab);
    setScreenStack([{ screen: "Home" }]);
  };

  const renderExploreTab = () => {
    switch (currentRoute.screen) {
      case "Explore":
        return (
          <ExploreScreen
            slug={currentRoute.params.slug}
            checkInDate={currentRoute.params.checkInDate}
            checkOutDate={currentRoute.params.checkOutDate}
            guestsCount={currentRoute.params.guestsCount}
          />
        );
      case "StayDetail":
        return (
          <StayDetailScreen
            slug={currentRoute.params.slug}
            checkInDate={currentRoute.params.checkInDate}
            checkOutDate={currentRoute.params.checkOutDate}
            guestsCount={currentRoute.params.guestsCount}
            accessToken={accessToken}
            onRequireAuth={onOpenAuth}
          />
        );
      case "RentalBooking":
        return (
          <RentalBookingScreen
            vehicle={currentRoute.params.vehicle}
            pickupDate={currentRoute.params.pickupDate}
            returnDate={currentRoute.params.returnDate}
            accessToken={accessToken}
            onRequireAuth={onOpenAuth}
          />
        );
      case "Checkout":
        return (
          <CheckoutScreen
            stay={currentRoute.params.stay}
            checkInDate={currentRoute.params.checkInDate}
            checkOutDate={currentRoute.params.checkOutDate}
            guestsCount={currentRoute.params.guestsCount}
            accessToken={accessToken}
            onRequireAuth={onOpenAuth}
          />
        );
      case "Home":
      default:
        return <HomeScreen accessToken={accessToken} />;
    }
  };

  const tabs: Array<{ key: TabKey; label: string; icon: keyof typeof MaterialIcons.glyphMap }> = [
    { key: "explore", label: "Explore", icon: "explore" },
    { key: "askme", label: "Ask Me", icon: "auto-awesome" },
    { key: "wishlist", label: "Wishlist", icon: "favorite" },
    { key: "trips", label: "Trips", icon: "luggage" },
    { key: "profile", label: "Profile", icon: "person" },
  ];

  return (
    <NavigationContext.Provider value={{ navigate, goBack, selectTab }}>
      <View style={styles.root}>
        <View style={styles.content}>
          {tab === "explore" ? renderExploreTab() : null}
          {tab === "wishlist" ? (
            <WishlistScreen accessToken={accessToken} onRequireAuth={onOpenAuth} />
          ) : null}
          {tab === "trips" ? (
            <TripsScreen accessToken={accessToken} onRequireAuth={onOpenAuth} />
          ) : null}
          {tab === "askme" ? <AskMeScreen /> : null}
          {tab === "profile" ? (
            <ProfileScreen
              accessToken={accessToken}
              profile={profile}
              activeRole={activeRole}
              onChangeRole={onChangeRole}
              onOpenAuth={onOpenAuth}
              onSignOut={onSignOut}
              onRetryProfile={onRetryProfile}
            />
          ) : null}
        </View>

        {isRootTab ? (
          <View style={styles.tabBar}>
            {tabs.map(({ key, label, icon }) => {
              const active = tab === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => selectTab(key)}
                  style={styles.tabItem}
                  accessibilityRole="tab"
                  accessibilityLabel={label}
                  accessibilityState={{ selected: active }}
                >
                  <MaterialIcons
                    name={icon}
                    size={22}
                    color={active ? stitchColors.primaryAccessible : stitchColors.onSurfaceVariant}
                  />
                  <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>
    </NavigationContext.Provider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: stitchColors.surface },
  content: { flex: 1 },
  tabBar: { minHeight: 62, flexDirection: "row", backgroundColor: stitchColors.surfaceContainerLowest, borderTopWidth: 1, borderTopColor: stitchColors.outlineVariant, paddingHorizontal: 6, paddingVertical: 6 },
  tabItem: { flex: 1, minHeight: 48, alignItems: "center", justifyContent: "center", paddingVertical: 2 },
  tabLabel: { ...stitchTypography.labelSm, color: stitchColors.onSurfaceVariant, marginTop: 3 },
  tabLabelActive: { color: stitchColors.primaryAccessible },
});

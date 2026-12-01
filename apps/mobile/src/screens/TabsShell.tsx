import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { colors, radii, spacing } from "@travellgo/design-tokens";
import { ActiveRole, ProfileResponse } from "../api/identity";

type TabKey = "explore" | "saved" | "trips" | "askme" | "profile";
type Pillar = "stays" | "rides" | "explore";

export function TabsShell({
  profile,
  activeRole,
  onChangeRole,
  onOpenAuth,
  onSignOut,
}: {
  profile: ProfileResponse | null;
  activeRole: ActiveRole;
  onChangeRole: (role: ActiveRole) => void;
  onOpenAuth: () => void;
  onSignOut: () => void;
}) {
  const [tab, setTab] = useState<TabKey>("explore");
  const [pillar, setPillar] = useState<Pillar>("stays");

  const tabs: Array<{ key: TabKey; label: string }> = [
    { key: "explore", label: "Explore" },
    { key: "saved", label: "Saved" },
    { key: "trips", label: "Trips" },
    { key: "askme", label: "AskMe" },
    { key: "profile", label: "Profile" },
  ];

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.content}>
        {tab === "explore" && (
          <View>
            {/* Airbnb-style Search Pill */}
            <View style={styles.searchPill}>
              <Text style={styles.searchTitle}>Where in India?</Text>
              <Text style={styles.searchSub}>
                {pillar === "stays"
                  ? "Stays · Any week · Add guests"
                  : pillar === "rides"
                  ? "Yellow-plate scooties & cars · Any date"
                  : "Goa · Udaipur · Jaipur · Manali"}
              </Text>
            </View>

            {/* Tri-Pillar Switcher */}
            <View style={styles.pillarRow}>
              {(["stays", "rides", "explore"] as Pillar[]).map((p) => (
                <Pressable
                  key={p}
                  onPress={() => setPillar(p)}
                  style={[
                    styles.pillarBtn,
                    pillar === p && styles.pillarBtnActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.pillarText,
                      pillar === p && styles.pillarTextActive,
                    ]}
                  >
                    {p === "stays" ? "Stays" : p === "rides" ? "Rides" : "Explore"}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.darkCard}>
              <Text style={styles.badge}>PHASE 1 READY</Text>
              <Text style={styles.darkTitle}>
                {pillar === "stays"
                  ? "Verified Heritage & Coastal Stays"
                  : pillar === "rides"
                  ? "Commercial Yellow-Plate Rentals"
                  : "Internal PostGIS Local Guides"}
              </Text>
              <Text style={styles.darkBody}>
                Phase 2 (Dec 6–11) connects live PostGIS search, destination guides, and map markers here.
              </Text>
            </View>
          </View>
        )}

        {tab === "saved" && (
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>Saved Wishlists</Text>
            <Text style={styles.infoBody}>
              Heart stays, scooties, and curated attractions to build your India shortlist.
            </Text>
          </View>
        )}

        {tab === "trips" && (
          <View style={styles.darkCard}>
            <Text style={styles.badge}>SCAPIA-STYLE PASS</Text>
            <Text style={styles.darkTitle}>Your Digital Travel Passes</Text>
            <Text style={styles.darkBody}>
              Confirmed stays and active commercial ride handovers will appear here as interactive passes in Phase 3 & 4.
            </Text>
          </View>
        )}

        {tab === "askme" && (
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>AskMe AI Travel Concierge</Text>
            <Text style={styles.infoBody}>
              Grounded in Indian Travelgo&apos;s verified internal catalog — zero fabricated places or Google Places API costs.
            </Text>
          </View>
        )}

        {tab === "profile" && (
          <View style={styles.profileWrap}>
            <View style={styles.darkCard}>
              <Text style={styles.badge}>ACTIVE MODE: {activeRole}</Text>
              <Text style={styles.darkTitle}>
                {profile?.displayName ?? "Guest Explorer"}
              </Text>
              <Text style={styles.darkBody}>
                {profile?.phone ?? profile?.email ?? "Sign in with +91 OTP to sync trips & partner tools."}
              </Text>
            </View>

            <View style={styles.infoCard}>
              <Text style={styles.infoTitle}>Switch Role Mode</Text>
              <View style={styles.roleRow}>
                {(["GUEST", "HOST", "VEHICLE_PROVIDER"] as ActiveRole[]).map((r) => (
                  <Pressable
                    key={r}
                    onPress={() => onChangeRole(r)}
                    style={[
                      styles.roleChip,
                      activeRole === r && styles.roleChipActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.roleChipText,
                        activeRole === r && styles.roleChipTextActive,
                      ]}
                    >
                      {r === "GUEST"
                        ? "Traveller"
                        : r === "HOST"
                        ? "Host"
                        : "Ride Partner"}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {profile ? (
                <Pressable onPress={onSignOut} style={styles.signOutBtn}>
                  <Text style={styles.signOutText}>Sign out</Text>
                </Pressable>
              ) : (
                <Pressable onPress={onOpenAuth} style={styles.signInBtn}>
                  <Text style={styles.signInText}>Log in or sign up</Text>
                </Pressable>
              )}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Airbnb-style 5-Tab Bottom Bar */}
      <View style={styles.tabBar}>
        {tabs.map(({ key, label }) => {
          const active = tab === key;
          return (
            <Pressable
              key={key}
              onPress={() => setTab(key)}
              style={styles.tabItem}
            >
              <View
                style={[styles.tabDot, active && styles.tabDotActive]}
              />
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  content: { padding: spacing.md, paddingBottom: spacing.xxl },
  searchPill: {
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
    marginBottom: spacing.md,
  },
  searchTitle: { fontSize: 14, fontWeight: "700", color: colors.ink },
  searchSub: { fontSize: 12, color: colors.mutedText, marginTop: 2 },
  pillarRow: {
    flexDirection: "row",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  pillarBtn: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
    paddingVertical: 10,
    alignItems: "center",
  },
  pillarBtnActive: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  pillarText: { fontSize: 13, fontWeight: "600", color: colors.inkSoft },
  pillarTextActive: { color: colors.surface },
  darkCard: {
    backgroundColor: colors.ink,
    borderRadius: radii.pass,
    padding: spacing.lg,
  },
  badge: {
    color: colors.terracottaSoft,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
  },
  darkTitle: {
    marginTop: spacing.sm,
    color: colors.surface,
    fontSize: 20,
    fontWeight: "700",
  },
  darkBody: {
    marginTop: spacing.xs,
    color: colors.line,
    fontSize: 13,
    lineHeight: 20,
  },
  infoCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.line,
    padding: spacing.lg,
  },
  infoTitle: { fontSize: 17, fontWeight: "700", color: colors.ink },
  infoBody: {
    marginTop: spacing.xs,
    fontSize: 13,
    lineHeight: 20,
    color: colors.inkSoft,
  },
  profileWrap: { gap: spacing.md },
  roleRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  roleChip: {
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  roleChipActive: {
    backgroundColor: colors.terracottaSoft,
    borderColor: colors.terracotta,
  },
  roleChipText: { fontSize: 12, fontWeight: "600", color: colors.ink },
  roleChipTextActive: { color: colors.terracotta },
  signInBtn: {
    marginTop: spacing.md,
    backgroundColor: colors.terracotta,
    borderRadius: radii.pill,
    paddingVertical: 12,
    alignItems: "center",
  },
  signInText: { color: colors.surface, fontSize: 14, fontWeight: "700" },
  signOutBtn: {
    marginTop: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.danger,
    paddingVertical: 10,
    alignItems: "center",
  },
  signOutText: { color: colors.danger, fontSize: 13, fontWeight: "700" },
  tabBar: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: colors.line,
    backgroundColor: colors.surface,
    paddingVertical: 10,
    paddingHorizontal: spacing.sm,
  },
  tabItem: { flex: 1, alignItems: "center", gap: 4 },
  tabDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "transparent",
  },
  tabDotActive: { backgroundColor: colors.terracotta },
  tabLabel: { fontSize: 11, fontWeight: "600", color: colors.mutedText },
  tabLabelActive: { color: colors.terracotta, fontWeight: "700" },
});

import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import {
  ActiveRole,
  mobileIdentityApi,
  ProfileResponse,
} from "../api/identity";
import { stitchColors, stitchRadii, stitchTypography } from "../theme/stitch";
import { useAppNavigation } from "./TabsShell";

export function ProfileScreen({
  accessToken,
  profile,
  activeRole,
  onChangeRole,
  onOpenAuth,
  onSignOut,
  onRetryProfile,
}: {
  accessToken: string | null;
  profile: ProfileResponse | null;
  activeRole: ActiveRole;
  onChangeRole: (role: ActiveRole) => void;
  onOpenAuth: () => void;
  onSignOut: () => Promise<void>;
  onRetryProfile: () => void;
}) {
  const { selectTab } = useAppNavigation();
  const [displayName, setDisplayName] = useState(profile?.displayName ?? "");
  const [saving, setSaving] = useState(false);
  const [requestingRole, setRequestingRole] = useState<"HOST" | "VEHICLE_PROVIDER" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    setDisplayName(profile?.displayName ?? "");
  }, [profile?.displayName]);

  const roles: Array<{ value: ActiveRole; label: string; icon: keyof typeof MaterialIcons.glyphMap }> = [
    { value: "GUEST", label: "Traveller", icon: "person-outline" },
    { value: "HOST", label: "Accommodation partner", icon: "home-work" },
    { value: "VEHICLE_PROVIDER", label: "Local rental vendor", icon: "two-wheeler" },
  ];

  async function saveProfile() {
    if (!accessToken) return;
    const name = displayName.trim();
    if (name.length < 2 || name.length > 80) {
      setError("Display name must be between 2 and 80 characters.");
      return;
    }
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await mobileIdentityApi.updateProfile(accessToken, { displayName: name });
      setNotice("Profile name updated.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not update your profile.");
    } finally {
      setSaving(false);
    }
  }

  async function requestRole(role: "HOST" | "VEHICLE_PROVIDER") {
    if (!accessToken) {
      onOpenAuth();
      return;
    }
    setRequestingRole(role);
    setError(null);
    setNotice(null);
    try {
      const request = await mobileIdentityApi.requestRole(accessToken, role);
      setNotice(`Your ${role === "HOST" ? "accommodation partner" : "local rental vendor"} request is ${request.status.toLowerCase()}.`);
      onRetryProfile();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not send this partner request.");
    } finally {
      setRequestingRole(null);
    }
  }

  async function signOut() {
    setSigningOut(true);
    setError(null);
    try {
      await onSignOut();
    } catch (signOutError) {
      setError(signOutError instanceof Error ? signOutError.message : "Could not sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.headline}>Profile</Text>
        {accessToken ? (
          <Pressable
            style={styles.signOutButton}
            onPress={() => void signOut()}
            disabled={signingOut}
            accessibilityRole="button"
            accessibilityLabel="Sign out"
            accessibilityState={{ disabled: signingOut, busy: signingOut }}
          >
            {signingOut ? (
              <ActivityIndicator size="small" color={stitchColors.onSurface} />
            ) : (
              <>
                <MaterialIcons name="logout" size={17} color={stitchColors.onSurface} />
                <Text style={styles.signOutText}>Sign out</Text>
              </>
            )}
          </Pressable>
        ) : null}
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {!accessToken ? (
          <View style={styles.card}>
            <View style={styles.identityRow}>
              <View style={styles.avatar}>
                <MaterialIcons name="person-outline" size={29} color={stitchColors.onPrimary} />
              </View>
              <View style={styles.identityCopy}>
                <Text style={styles.title}>Welcome to Hopstay</Text>
                <Text style={styles.bodyText}>Sign in to manage your account and saved stays.</Text>
              </View>
            </View>
            <Pressable style={styles.primaryButton} onPress={onOpenAuth}>
              <Text style={styles.primaryButtonText}>Sign in or create account</Text>
            </Pressable>
          </View>
        ) : !profile ? (
          <View style={styles.card}>
            <MaterialIcons name="account-circle" size={38} color={stitchColors.primaryAccessible} />
            <Text style={styles.title}>Account details unavailable</Text>
            <Text style={styles.bodyText}>You’re signed in, but Hopstay couldn’t load your profile.</Text>
            <Pressable style={styles.secondaryButton} onPress={onRetryProfile}>
              <Text style={styles.secondaryButtonText}>Retry</Text>
            </Pressable>
          </View>
        ) : (
          <>
            <View style={styles.card}>
              <View style={styles.identityRow}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {(profile.displayName?.trim().charAt(0) || profile.email?.charAt(0) || "T").toUpperCase()}
                  </Text>
                </View>
                <View style={styles.identityCopy}>
                  <Text style={styles.title}>{profile.displayName || "Hopstay traveller"}</Text>
                  {profile.email ? <Text style={styles.bodyText}>{profile.email}</Text> : null}
                  {profile.phone ? <Text style={styles.bodyText}>{profile.phone}</Text> : null}
                  {profile.emailVerified || profile.phoneVerified ? (
                    <View style={styles.verifiedBadge}>
                      <MaterialIcons name="verified" size={14} color={stitchColors.onSecondaryContainer} />
                      <Text style={styles.verifiedText}>
                        {profile.emailVerified && profile.phoneVerified
                          ? "Email and phone verified"
                          : profile.emailVerified
                            ? "Email verified"
                            : "Phone verified"}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>

              <Text style={styles.label}>Display name</Text>
              <TextInput
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="Your name"
                placeholderTextColor={stitchColors.onSurfaceVariant}
                style={styles.input}
                accessibilityLabel="Display name"
              />
              <Pressable
                style={[styles.secondaryButton, saving && styles.disabled]}
                onPress={() => void saveProfile()}
                disabled={saving}
                accessibilityRole="button"
                accessibilityState={{ disabled: saving, busy: saving }}
              >
                {saving ? <ActivityIndicator size="small" color={stitchColors.primaryAccessible} /> : null}
                <Text style={styles.secondaryButtonText}>{saving ? "Saving..." : "Save profile"}</Text>
              </Pressable>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Hopstay account</Text>
              <Text style={styles.bodyText}>
                Your account uses phone or email verification. No identity documents are required for ordinary traveller registration.
              </Text>
              <View style={styles.divider} />
              <Text style={styles.label}>Traveling as</Text>
              <View style={styles.roleList}>
                {roles.map(({ value, label, icon }) => {
                  const available = value === "GUEST" || profile.roles.includes(value);
                  const selected = activeRole === value;
                  return (
                    <Pressable
                      key={value}
                      style={[styles.roleOption, selected && styles.roleOptionSelected, !available && styles.roleOptionUnavailable]}
                      onPress={() => available && onChangeRole(value)}
                      disabled={!available}
                      accessibilityRole="radio"
                      accessibilityState={{ selected, disabled: !available }}
                    >
                      <MaterialIcons name={icon} size={19} color={selected ? stitchColors.primaryAccessible : stitchColors.onSurfaceVariant} />
                      <Text style={[styles.roleText, selected && styles.roleTextSelected]}>{label}</Text>
                      {available ? (
                        <MaterialIcons name={selected ? "radio-button-checked" : "radio-button-unchecked"} size={20} color={selected ? stitchColors.primaryAccessible : stitchColors.onSurfaceVariant} />
                      ) : (
                        <Text style={styles.rolePending}>Request access</Text>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Partner with Hopstay</Text>
              <Text style={styles.bodyText}>
                Accommodation partners and local rental vendors have separate onboarding and approval.
              </Text>
              {(["HOST", "VEHICLE_PROVIDER"] as const).map((role) => {
                const pending = profile.roleRequests.some(
                  (request) => request.role === role && request.status.toUpperCase() === "PENDING"
                );
                const alreadyApproved = profile.roles.includes(role);
                return (
                  <View key={role} style={styles.partnerRow}>
                    <View style={styles.partnerCopy}>
                      <Text style={styles.partnerTitle}>
                        {role === "HOST" ? "Accommodation partner" : "Local rental vendor"}
                      </Text>
                      <Text style={styles.bodyText}>
                        {alreadyApproved
                          ? "Partner access is active."
                          : pending
                            ? "Your request is pending review."
                            : role === "HOST"
                              ? "Apply to list and manage accommodation."
                              : "Apply to list commercial rental vehicles."}
                      </Text>
                    </View>
                    {!alreadyApproved && !pending ? (
                      <Pressable
                        style={styles.requestButton}
                        onPress={() => void requestRole(role)}
                        disabled={requestingRole !== null}
                        accessibilityRole="button"
                      >
                        {requestingRole === role ? (
                          <ActivityIndicator size="small" color={stitchColors.primaryAccessible} />
                        ) : (
                          <Text style={styles.requestButtonText}>Request</Text>
                        )}
                      </Pressable>
                    ) : null}
                  </View>
                );
              })}
            </View>
          </>
        )}

        {error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}
        {notice ? (
          <View style={styles.noticeCard}>
            <Text style={styles.noticeText}>{notice}</Text>
          </View>
        ) : null}

        <Pressable style={styles.helpCard} onPress={() => selectTab("askme")} accessibilityRole="button">
          <View style={styles.helpIcon}>
            <MaterialIcons name="auto-awesome" size={19} color={stitchColors.primaryAccessible} />
          </View>
          <View style={styles.helpCopy}>
            <Text style={styles.title}>Need trip help?</Text>
            <Text style={styles.bodyText}>Ask Hopstay AI for trip ideas and verified listings.</Text>
          </View>
          <MaterialIcons name="chevron-right" size={21} color={stitchColors.onSurfaceVariant} />
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: stitchColors.surface },
  header: { minHeight: 62, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: stitchColors.outlineVariant },
  headline: { ...stitchTypography.headlineLgMobile, color: stitchColors.onSurface },
  signOutButton: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, borderWidth: 1, borderColor: stitchColors.outlineVariant, borderRadius: stitchRadii.full },
  signOutText: { ...stitchTypography.labelMd, color: stitchColors.onSurface },
  content: { padding: 16, gap: 14, paddingBottom: 28 },
  card: { padding: 16, gap: 13, borderRadius: stitchRadii.md, borderWidth: 1, borderColor: stitchColors.outlineVariant, backgroundColor: stitchColors.surfaceContainerLowest },
  identityRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: { width: 54, height: 54, alignItems: "center", justifyContent: "center", borderRadius: 27, backgroundColor: stitchColors.primary },
  avatarText: { ...stitchTypography.headlineSm, color: stitchColors.onPrimary },
  identityCopy: { flex: 1, gap: 4 },
  title: { ...stitchTypography.titleMd, color: stitchColors.onSurface },
  sectionTitle: { ...stitchTypography.headlineSm, color: stitchColors.onSurface },
  bodyText: { ...stitchTypography.bodySm, color: stitchColors.onSurfaceVariant },
  verifiedBadge: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, minHeight: 26, borderRadius: stitchRadii.full, backgroundColor: stitchColors.secondaryContainer },
  verifiedText: { ...stitchTypography.labelSm, color: stitchColors.onSecondaryContainer },
  label: { ...stitchTypography.labelMd, color: stitchColors.onSurface },
  input: { minHeight: 48, paddingHorizontal: 13, borderWidth: 1, borderColor: stitchColors.outlineVariant, borderRadius: stitchRadii.default, color: stitchColors.onSurface, fontFamily: "HankenGrotesk-Regular", fontSize: 16 },
  primaryButton: { minHeight: 48, alignItems: "center", justifyContent: "center", borderRadius: stitchRadii.full, backgroundColor: stitchColors.primary },
  primaryButtonText: { ...stitchTypography.labelLg, color: stitchColors.onPrimary },
  secondaryButton: { minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, borderWidth: 1, borderColor: stitchColors.primary, borderRadius: stitchRadii.full },
  secondaryButtonText: { ...stitchTypography.labelMd, color: stitchColors.primaryAccessible },
  disabled: { opacity: 0.6 },
  divider: { height: 1, backgroundColor: stitchColors.outlineVariant },
  roleList: { gap: 8 },
  roleOption: { minHeight: 50, flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 11, borderWidth: 1, borderColor: stitchColors.outlineVariant, borderRadius: stitchRadii.default },
  roleOptionSelected: { borderColor: stitchColors.primary, backgroundColor: stitchColors.surfaceVariant },
  roleOptionUnavailable: { opacity: 0.75 },
  roleText: { flex: 1, ...stitchTypography.labelMd, color: stitchColors.onSurface },
  roleTextSelected: { color: stitchColors.primaryAccessible },
  rolePending: { ...stitchTypography.labelSm, color: stitchColors.onSurfaceVariant },
  partnerRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: stitchColors.outlineVariant },
  partnerCopy: { flex: 1, gap: 4 },
  partnerTitle: { ...stitchTypography.labelMd, color: stitchColors.onSurface },
  requestButton: { minWidth: 78, minHeight: 44, alignItems: "center", justifyContent: "center", paddingHorizontal: 12, borderWidth: 1, borderColor: stitchColors.primary, borderRadius: stitchRadii.full },
  requestButtonText: { ...stitchTypography.labelMd, color: stitchColors.primaryAccessible },
  errorCard: { padding: 12, borderRadius: stitchRadii.default, backgroundColor: stitchColors.errorContainer },
  errorText: { ...stitchTypography.bodySm, color: stitchColors.error },
  noticeCard: { padding: 12, borderRadius: stitchRadii.default, backgroundColor: stitchColors.secondaryContainer },
  noticeText: { ...stitchTypography.bodySm, color: stitchColors.onSecondaryContainer },
  helpCard: { minHeight: 76, flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: stitchRadii.md, borderWidth: 1, borderColor: stitchColors.outlineVariant, backgroundColor: stitchColors.surfaceContainerLowest },
  helpIcon: { width: 42, height: 42, alignItems: "center", justifyContent: "center", borderRadius: 21, backgroundColor: stitchColors.surfaceContainer },
  helpCopy: { flex: 1, gap: 4 },
});

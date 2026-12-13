import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { stitchColors, stitchRadii, stitchSpacing, stitchTypography } from "../theme/stitch";
import {
  AuthTokens,
  mobileIdentityApi,
} from "../api/identity";
import { Button } from "../components/Button";
import { StitchReferenceImage } from "../components/StitchReferenceImage";

export function WelcomeAuthScreen({
  onAuthenticated,
  onContinueAsGuest,
}: {
  onAuthenticated: (tokens: AuthTokens) => Promise<void>;
  onContinueAsGuest: () => void;
}) {
  const [phoneDigits, setPhoneDigits] = useState("");
  const [step, setStep] = useState<"INPUT" | "OTP">("INPUT");
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [acceptedPolicies, setAcceptedPolicies] = useState(false);

  const target = `+91${phoneDigits}`;

  async function handleRequestOtp() {
    if (!/^[6-9]\d{9}$/.test(phoneDigits)) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await mobileIdentityApi.requestOtp("PHONE", target);
      setChallengeId(res.challengeId);
      setStep("OTP");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send OTP.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp() {
    if (!challengeId || !/^\d{6}$/.test(otpCode)) {
      setError("Enter the 6-digit OTP.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const tokens = await mobileIdentityApi.verifyOtp({
        challengeId,
        code: otpCode,
        acceptTerms: acceptedPolicies,
        acceptPrivacy: acceptedPolicies,
      });
      await onAuthenticated(tokens);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <StitchReferenceImage kind="villa" style={styles.heroContainer}>
          <View style={styles.topBar}>
            <View style={styles.brandBadge}>
              <View style={styles.brandMark}>
                <Text style={styles.brandMarkText}>H</Text>
              </View>
              <Text style={styles.brandText}>Hopstay</Text>
            </View>
          </View>

          <View style={styles.heroTitles}>
            <Text style={styles.heroTitle}>Welcome to Hopstay</Text>
            <Text style={styles.heroSubtitle}>Stay. Explore. Ride. Discover.</Text>
          </View>
        </StitchReferenceImage>

        {/* Overlapping Auth Card */}
        <View style={styles.authCard}>
          {step === "INPUT" ? (
            <View style={styles.stepContainer}>
              <Text style={styles.titleMd}>Sign in with phone</Text>
              <Text style={styles.bodySm}>We’ll send a one-time code to verify your number.</Text>

              <View style={styles.phoneInputRow}>
                <View style={styles.countryCodeBadge}>
                  <Text style={styles.countryCodeText}>IN +91</Text>
                </View>
                <TextInput
                  style={styles.phoneInput}
                  keyboardType="number-pad"
                  maxLength={10}
                  value={phoneDigits}
                  onChangeText={(t) => setPhoneDigits(t.replace(/\D/g, ""))}
                  placeholder="10-digit mobile number"
                  placeholderTextColor={stitchColors.onSurfaceVariant}
                />
              </View>

              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              <Button
                label="Continue with Phone"
                icon="sms"
                onPress={handleRequestOtp}
                loading={loading}
              />
              <Pressable
                style={styles.guestButton}
                onPress={onContinueAsGuest}
                accessibilityRole="button"
              >
                <Text style={styles.guestButtonText}>Continue browsing as guest</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.stepContainer}>
              <View style={styles.otpHeader}>
                <View>
                  <Text style={styles.titleMd}>Enter OTP</Text>
                  <Text style={styles.bodySm}>Sent to +91 {phoneDigits}</Text>
                </View>
                <Pressable
                  style={styles.editButton}
                  onPress={() => setStep("INPUT")}
                  accessibilityRole="button"
                  accessibilityLabel="Edit phone number"
                >
                  <Text style={styles.editText}>Edit</Text>
                </Pressable>
              </View>

              <TextInput
                style={styles.otpInput}
                keyboardType="number-pad"
                maxLength={6} // Using 6 digit standard fallback in backend
                value={otpCode}
                onChangeText={(t) => setOtpCode(t.replace(/\D/g, ""))}
                placeholder="------"
                placeholderTextColor={stitchColors.onSurfaceVariant}
              />
              <Pressable
                style={styles.consentRow}
                onPress={() => setAcceptedPolicies((accepted) => !accepted)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: acceptedPolicies }}
              >
                <MaterialIcons
                  name={acceptedPolicies ? "check-box" : "check-box-outline-blank"}
                  size={21}
                  color={acceptedPolicies ? stitchColors.primaryAccessible : stitchColors.onSurfaceVariant}
                />
                <Text style={styles.bodySm}>I agree to the Terms of Service and Privacy Policy.</Text>
              </Pressable>
              {error ? <Text style={styles.errorText}>{error}</Text> : null}

              <Button
                label="Verify & continue"
                onPress={handleVerifyOtp}
                loading={loading}
                disabled={!acceptedPolicies}
              />
            </View>
          )}
        </View>

        {/* Trust Strip */}
        <View style={styles.trustStrip}>
          <MaterialIcons name="shield" size={18} color={stitchColors.secondary} />
          <Text style={styles.trustText}>Traveller sign-up does not require identity documents.</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: stitchColors.surface,
    paddingBottom: stitchSpacing.pageMargin,
  },
  heroContainer: {
    height: 224,
    width: "100%",
    backgroundColor: stitchColors.navy,
    borderBottomLeftRadius: stitchRadii.md,
    borderBottomRightRadius: stitchRadii.md,
    overflow: "hidden",
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    padding: 18,
  },
  brandBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.9)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: stitchRadii.full,
    gap: 8,
  },
  brandMark: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: stitchColors.primary,
  },
  brandMarkText: { ...stitchTypography.labelMd, color: stitchColors.onPrimary },
  brandText: {
    ...stitchTypography.labelMd,
    color: stitchColors.onSurface,
  },
  heroTitles: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 18,
    gap: 4,
  },
  heroTitle: {
    ...stitchTypography.headlineLgMobile,
    color: "#FFFFFF",
  },
  heroSubtitle: {
    ...stitchTypography.bodyMd,
    color: "rgba(255,255,255,0.9)",
  },
  authCard: {
    marginTop: -20,
    marginHorizontal: 16,
    backgroundColor: stitchColors.surfaceContainerLowest,
    borderRadius: stitchRadii.md,
    padding: 20,
    borderWidth: 1,
    borderColor: stitchColors.outlineVariant,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  stepContainer: {
    gap: 16,
  },
  titleMd: {
    ...stitchTypography.titleMd,
    color: stitchColors.onSurface,
  },
  bodySm: {
    ...stitchTypography.bodySm,
    color: stitchColors.onSurfaceVariant,
  },
  phoneInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  countryCodeBadge: {
    height: 44,
    paddingHorizontal: 12,
    borderRadius: stitchRadii.default,
    backgroundColor: stitchColors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: "rgba(224, 191, 185, 0.8)",
    justifyContent: "center",
  },
  countryCodeText: {
    ...stitchTypography.labelMd,
    color: stitchColors.onSurface,
  },
  phoneInput: {
    flex: 1,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: stitchRadii.default,
    backgroundColor: stitchColors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: "rgba(224, 191, 185, 0.8)",
    ...stitchTypography.monoMd,
    color: stitchColors.onSurface,
  },
  otpHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  editText: {
    ...stitchTypography.labelMd,
    color: stitchColors.primaryAccessible,
  },
  editButton: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  otpInput: {
    height: 48,
    borderRadius: stitchRadii.default,
    backgroundColor: stitchColors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: stitchColors.primary,
    textAlign: "center",
    ...stitchTypography.monoMd,
    fontSize: 20,
    letterSpacing: 4,
    color: stitchColors.onSurface,
  },
  errorText: {
    color: stitchColors.error,
    ...stitchTypography.labelMd,
  },
  guestButton: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: stitchRadii.full,
    borderWidth: 1,
    borderColor: stitchColors.outlineVariant,
  },
  guestButtonText: {
    ...stitchTypography.labelLg,
    color: stitchColors.primaryAccessible,
  },
  consentRow: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 8 },
  trustStrip: {
    marginHorizontal: 16,
    marginTop: 20,
    padding: 14,
    borderRadius: stitchRadii.default,
    backgroundColor: stitchColors.secondaryContainer,
    borderWidth: 1,
    borderColor: stitchColors.outlineVariant,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  trustText: {
    ...stitchTypography.labelMd,
    color: stitchColors.onSecondaryContainer,
  },
});

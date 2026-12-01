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
import { brand, colors, radii, spacing } from "@travellgo/design-tokens";
import {
  AuthTokens,
  mobileIdentityApi,
  OtpChannel,
} from "../api/identity";

export function WelcomeAuthScreen({
  onAuthenticated,
  onContinueAsGuest,
}: {
  onAuthenticated: (tokens: AuthTokens) => void;
  onContinueAsGuest: () => void;
}) {
  const [channel, setChannel] = useState<OtpChannel>("PHONE");
  const [phoneDigits, setPhoneDigits] = useState("");
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"INPUT" | "OTP">("INPUT");
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [resendSeconds, setResendSeconds] = useState(0);
  const [acceptTerms, setAcceptTerms] = useState(true);
  const [acceptPrivacy, setAcceptPrivacy] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = setInterval(() => {
      setResendSeconds((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendSeconds]);

  const target =
    channel === "PHONE" ? `+91${phoneDigits}` : email.trim().toLowerCase();

  async function handleRequestOtp() {
    if (channel === "PHONE" && !/^[6-9]\d{9}$/.test(phoneDigits)) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (channel === "EMAIL" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await mobileIdentityApi.requestOtp(channel, target);
      setChallengeId(res.challengeId);
      setStep("OTP");
      setResendSeconds(30);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send OTP.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp() {
    if (!challengeId || otpCode.length !== 6) {
      setError("Enter the 6-digit OTP.");
      return;
    }
    if (!acceptTerms || !acceptPrivacy) {
      setError("Please accept Terms & Privacy Policy (DPDP Act 2023).");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const tokens = await mobileIdentityApi.verifyOtp({
        challengeId,
        code: otpCode,
        acceptTerms,
        acceptPrivacy,
      });
      onAuthenticated(tokens);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      {/* Scapia-style dark welcome card */}
      <View style={styles.heroCard}>
        <View style={styles.brandRow}>
          <View style={styles.brandMark}>
            <Text style={styles.brandInitial}>t</Text>
          </View>
          <Text style={styles.brandText}>{brand.name}</Text>
        </View>
        <Text style={styles.heroTitle}>Stay. Explore. Ride.</Text>
        <Text style={styles.heroSubtitle}>
          Heritage stays, verified yellow-plate scooties, and grounded AI trip planning across India.
        </Text>
      </View>

      {/* Airbnb-style rounded auth card */}
      <View style={styles.authCard}>
        <View style={styles.channelTabs}>
          {(["PHONE", "EMAIL"] as OtpChannel[]).map((ch) => (
            <Pressable
              key={ch}
              disabled={step === "OTP"}
              onPress={() => {
                setChannel(ch);
                setError(null);
              }}
              style={[
                styles.channelTab,
                channel === ch && styles.channelTabActive,
              ]}
            >
              <Text
                style={[
                  styles.channelTabText,
                  channel === ch && styles.channelTabTextActive,
                ]}
              >
                {ch === "PHONE" ? "Phone (+91)" : "Email OTP"}
              </Text>
            </Pressable>
          ))}
        </View>

        {step === "INPUT" ? (
          <>
            <Text style={styles.label}>
              {channel === "PHONE" ? "MOBILE NUMBER" : "EMAIL ADDRESS"}
            </Text>
            {channel === "PHONE" ? (
              <View style={styles.phoneRow}>
                <Text style={styles.prefix}>+91</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="number-pad"
                  maxLength={10}
                  value={phoneDigits}
                  onChangeText={(t) => setPhoneDigits(t.replace(/\D/g, ""))}
                  placeholder="98765 43210"
                  placeholderTextColor={colors.mutedText}
                />
              </View>
            ) : (
              <TextInput
                style={styles.emailInput}
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.in"
                placeholderTextColor={colors.mutedText}
              />
            )}

            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <Pressable
              style={styles.primaryBtn}
              onPress={handleRequestOtp}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={colors.surface} />
              ) : (
                <Text style={styles.primaryBtnText}>Continue with OTP</Text>
              )}
            </Pressable>
          </>
        ) : (
          <>
            <Text style={styles.label}>ENTER 6-DIGIT OTP SENT TO {target}</Text>
            <TextInput
              style={styles.otpInput}
              keyboardType="number-pad"
              maxLength={6}
              value={otpCode}
              onChangeText={(t) => setOtpCode(t.replace(/\D/g, ""))}
              placeholder="123456"
              placeholderTextColor={colors.mutedText}
            />
            {error ? <Text style={styles.errorText}>{error}</Text> : null}

            <Pressable
              style={styles.primaryBtn}
              onPress={handleVerifyOtp}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={colors.surface} />
              ) : (
                <Text style={styles.primaryBtnText}>Verify & Continue</Text>
              )}
            </Pressable>

            <Pressable
              onPress={() => setAcceptTerms((v) => !v)}
              style={{ marginTop: 10 }}
            >
              <Text style={styles.linkBtnText}>
                {acceptTerms ? "☑" : "☐"} Accept Terms & Privacy Policy (DPDP Act 2023)
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setAcceptPrivacy((v) => !v)}
              style={{ marginTop: 4 }}
            >
              <Text style={styles.linkBtnText}>
                {acceptPrivacy ? "☑" : "☐"} Consent to OTP verification data processing
              </Text>
            </Pressable>

            {resendSeconds > 0 ? (
              <Text style={[styles.linkBtnText, { textAlign: "center", marginTop: 10, color: colors.mutedText }]}>
                Resend OTP in {resendSeconds}s
              </Text>
            ) : (
              <Pressable onPress={handleRequestOtp} style={styles.linkBtn}>
                <Text style={styles.linkBtnText}>Resend OTP</Text>
              </Pressable>
            )}

            <Pressable
              onPress={() => {
                setStep("INPUT");
                setOtpCode("");
                setError(null);
              }}
              style={styles.linkBtn}
            >
              <Text style={styles.linkBtnText}>Change number or email</Text>
            </Pressable>
          </>
        )}

        <Pressable
          onPress={async () => {
            const gmail = email.trim() || "traveller@gmail.com";
            setLoading(true);
            setError(null);
            try {
              const tokens = await mobileIdentityApi.loginWithGoogle({
                email: gmail,
                displayName: gmail.split("@")[0],
                acceptTerms: true,
                acceptPrivacy: true,
              });
              onAuthenticated(tokens);
            } catch (err) {
              setError(err instanceof Error ? err.message : "Google Sign-In failed.");
            } finally {
              setLoading(false);
            }
          }}
          style={styles.googleBtn}
        >
          <Text style={styles.googleBtnText}>Continue with Google / Gmail</Text>
        </Pressable>

        <Pressable onPress={onContinueAsGuest} style={styles.guestBtn}>
          <Text style={styles.guestBtnText}>Browse app as Guest</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: spacing.md,
    justifyContent: "center",
    backgroundColor: colors.paper,
  },
  heroCard: {
    backgroundColor: colors.ink,
    borderRadius: radii.pass,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  brandMark: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.terracotta,
    alignItems: "center",
    justifyContent: "center",
  },
  brandInitial: {
    color: colors.surface,
    fontSize: 18,
    fontWeight: "700",
    fontStyle: "italic",
  },
  brandText: {
    color: colors.surface,
    fontSize: 15,
    fontWeight: "700",
  },
  heroTitle: {
    marginTop: spacing.md,
    color: colors.surface,
    fontSize: 26,
    fontWeight: "700",
  },
  heroSubtitle: {
    marginTop: spacing.xs,
    color: colors.line,
    fontSize: 13,
    lineHeight: 20,
  },
  authCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.pass,
    borderWidth: 1,
    borderColor: colors.line,
    padding: spacing.lg,
  },
  channelTabs: {
    flexDirection: "row",
    backgroundColor: colors.muted,
    borderRadius: radii.pill,
    padding: 4,
    marginBottom: spacing.md,
  },
  channelTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radii.pill,
    alignItems: "center",
  },
  channelTabActive: {
    backgroundColor: colors.surface,
  },
  channelTabText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.mutedText,
  },
  channelTabTextActive: {
    color: colors.ink,
  },
  label: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.inkSoft,
    marginBottom: 8,
    letterSpacing: 0.8,
  },
  phoneRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.input,
    backgroundColor: colors.surface,
  },
  prefix: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRightWidth: 1,
    borderRightColor: colors.line,
    fontWeight: "700",
    color: colors.ink,
  },
  input: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.ink,
  },
  emailInput: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.input,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.ink,
  },
  otpInput: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.input,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 20,
    fontWeight: "700",
    letterSpacing: 8,
    textAlign: "center",
    color: colors.ink,
  },
  errorText: {
    marginTop: spacing.sm,
    color: colors.danger,
    fontSize: 12,
    fontWeight: "600",
  },
  primaryBtn: {
    marginTop: spacing.md,
    backgroundColor: colors.terracotta,
    borderRadius: radii.pill,
    paddingVertical: 14,
    alignItems: "center",
  },
  primaryBtnText: {
    color: colors.surface,
    fontSize: 14,
    fontWeight: "700",
  },
  linkBtn: {
    marginTop: spacing.sm,
    alignItems: "center",
    paddingVertical: 6,
  },
  linkBtnText: {
    color: colors.terracotta,
    fontSize: 12,
    fontWeight: "600",
  },
  guestBtn: {
    marginTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.muted,
    paddingTop: spacing.md,
    alignItems: "center",
  },
  googleBtn: {
    marginTop: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    paddingVertical: 12,
    alignItems: "center",
  },
  googleBtnText: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: "700",
  },
  guestBtnText: {
    color: colors.inkSoft,
    fontSize: 13,
    fontWeight: "600",
  },
});

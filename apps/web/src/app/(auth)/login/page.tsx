"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { identityApi, OtpChannel } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import {
  Badge,
  Button,
  Card,
  OtpInput,
  PhoneInput,
} from "@/components/ui/Primitives";
import { IconArrowRight, IconShieldCheck } from "@/components/ui/Icons";

export default function LoginPage() {
  const router = useRouter();
  const { completeLogin, isAuthenticated } = useAuth();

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
    if (isAuthenticated) {
      router.replace("/account");
    }
  }, [isAuthenticated, router]);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = setInterval(() => setResendSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [resendSeconds]);

  const target =
    channel === "PHONE" ? `+91${phoneDigits}` : email.trim().toLowerCase();

  const canRequest =
    channel === "PHONE"
      ? /^[6-9]\d{9}$/.test(phoneDigits)
      : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!canRequest) {
      setError(
        channel === "PHONE"
          ? "Enter a valid 10-digit Indian mobile number starting with 6–9."
          : "Enter a valid email address."
      );
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const challenge = await identityApi.requestOtp(channel, target);
      setChallengeId(challenge.challengeId);
      setStep("OTP");
      setResendSeconds(30);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send OTP.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!challengeId || otpCode.length !== 6) {
      setError("Enter the 6-digit OTP sent to you.");
      return;
    }
    if (!acceptTerms || !acceptPrivacy) {
      setError("Please accept Terms & Privacy Policy (DPDP Act 2023) to continue.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const tokens = await identityApi.verifyOtp({
        challengeId,
        code: otpCode,
        acceptTerms,
        acceptPrivacy,
      });
      await completeLogin(tokens);
      router.push("/onboarding");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid or expired OTP.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    const gmail =
      email.trim().toLowerCase() ||
      window.prompt("Enter your Gmail address for Google Sign-In:", "traveller@gmail.com") ||
      "";
    if (!gmail) return;
    setLoading(true);
    setError(null);
    try {
      const tokens = await identityApi.loginWithGoogle({
        email: gmail,
        displayName: gmail.split("@")[0],
        acceptTerms,
        acceptPrivacy,
      });
      await completeLogin(tokens);
      router.push("/onboarding");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google Sign-In failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F7F4EF] px-4 py-10">
      <div className="mx-auto max-w-[440px]">
        <Link href="/" className="mb-8 inline-flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-[#172B3A] font-serif text-lg font-bold italic text-white">
            t
          </span>
          <span className="text-[15px] font-bold tracking-tight text-[#172B3A]">
            Indian Travelgo
          </span>
        </Link>

        {/* Scapia-inspired matte dark welcome banner */}
        <Card dark className="mb-5 p-6">
          <Badge tone="terracotta">Stay · Explore · Ride</Badge>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-white">
            Welcome to Indian Travelgo
          </h1>
          <p className="mt-1.5 text-sm text-[#DDDCD3]">
            One account for heritage stays, verified yellow-plate rides, and grounded local discovery.
          </p>
        </Card>

        {/* Airbnb-style centered auth card */}
        <Card className="rounded-[24px] p-6 sm:p-7">
          <div className="mb-5 flex rounded-full bg-[#E5E9E8] p-1">
            {(["PHONE", "EMAIL"] as OtpChannel[]).map((ch) => (
              <button
                key={ch}
                type="button"
                disabled={step === "OTP"}
                onClick={() => {
                  setChannel(ch);
                  setError(null);
                }}
                className={`flex-1 rounded-full py-2 text-xs font-semibold transition cursor-pointer ${
                  channel === ch
                    ? "bg-white text-[#172B3A] shadow-xs"
                    : "text-[#5B6A74]"
                }`}
              >
                {ch === "PHONE" ? "Phone (+91)" : "Email OTP"}
              </button>
            ))}
          </div>

          {step === "INPUT" ? (
            <form onSubmit={handleRequestOtp} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#2C4558]">
                  {channel === "PHONE" ? "Mobile Number" : "Email Address"}
                </label>
                {channel === "PHONE" ? (
                  <PhoneInput
                    value={phoneDigits}
                    onChange={setPhoneDigits}
                    disabled={loading}
                  />
                ) : (
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={loading}
                    placeholder="you@example.in"
                    className="w-full rounded-[12px] border border-[#DDDCD3] bg-white px-4 py-3 text-sm font-medium text-[#172B3A] outline-none focus:border-[#172B3A] focus:ring-1 focus:ring-[#172B3A]"
                  />
                )}
              </div>

              {error && (
                <p className="rounded-[12px] bg-[#B83A3A]/10 px-3.5 py-2.5 text-xs font-medium text-[#B83A3A]">
                  {error}
                </p>
              )}

              <Button
                type="submit"
                disabled={loading}
                className="w-full py-3 text-sm"
              >
                {loading ? "Sending OTP..." : "Continue"}
                <IconArrowRight className="h-4 w-4" />
              </Button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              <div>
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-[#172B3A]">
                    Enter 6-digit OTP
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setStep("INPUT");
                      setOtpCode("");
                      setError(null);
                    }}
                    className="text-xs font-semibold text-[#F36B45] hover:underline cursor-pointer"
                  >
                    Change
                  </button>
                </div>
                <p className="mt-1 text-xs text-[#5B6A74]">
                  Sent to <span className="font-semibold text-[#172B3A]">{target}</span>
                </p>
              </div>

              <OtpInput value={otpCode} onChange={setOtpCode} disabled={loading} />

              <div className="space-y-2.5 rounded-[14px] bg-[#F7F4EF] p-3.5 text-xs text-[#2C4558]">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptTerms}
                    onChange={(e) => setAcceptTerms(e.target.checked)}
                    className="mt-0.5 accent-[#F36B45]"
                  />
                  <span>I accept the Indian Travelgo Terms of Service.</span>
                </label>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptPrivacy}
                    onChange={(e) => setAcceptPrivacy(e.target.checked)}
                    className="mt-0.5 accent-[#F36B45]"
                  />
                  <span>
                    I consent to data processing under the Privacy Policy (DPDP Act 2023).
                  </span>
                </label>
              </div>

              {error && (
                <p className="rounded-[12px] bg-[#B83A3A]/10 px-3.5 py-2.5 text-xs font-medium text-[#B83A3A]">
                  {error}
                </p>
              )}

              <Button
                type="submit"
                disabled={loading || otpCode.length !== 6}
                className="w-full py-3 text-sm"
              >
                {loading ? "Verifying..." : "Verify & Continue"}
              </Button>

              <div className="text-center text-xs text-[#5B6A74]">
                {resendSeconds > 0 ? (
                  <span>Resend OTP in {resendSeconds}s</span>
                ) : (
                  <button
                    type="button"
                    onClick={handleRequestOtp}
                    className="font-semibold text-[#172B3A] hover:underline cursor-pointer"
                  >
                    Resend OTP
                  </button>
                )}
              </div>
            </form>
          )}

          <div className="mt-5 border-t border-[#E5E9E8] pt-4">
            <Button
              type="button"
              variant="outline"
              disabled={loading}
              onClick={() => void handleGoogleLogin()}
              className="w-full py-2.5 text-xs"
            >
              Continue with Google / Gmail
            </Button>
          </div>

          <div className="mt-4 flex items-center gap-2 border-t border-[#E5E9E8] pt-4 text-xs text-[#5B6A74]">
            <IconShieldCheck className="h-4 w-4 text-[#52765B]" />
            <span>Encrypted OTP verification · Zero spam guarantee</span>
          </div>
        </Card>
      </div>
    </main>
  );
}

"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { hopstayApi } from "@/lib/hopstay-api";
import { useAuth } from "@/lib/auth-context";

export default function LoginPage() {
  const router = useRouter();
  const { completeLogin } = useAuth();
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("98204 51290");
  const [otp, setOtp] = useState<string[]>(["4", "8", "2", "9", "", ""]);
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  function handleOtpChange(index: number, value: string) {
    const cleaned = value.replace(/\D/g, "").slice(-1);
    setOtp((prev) => {
      const next = [...prev];
      next[index] = cleaned;
      return next;
    });
    if (cleaned && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  }

  function handleOtpKeyDown(
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  }

  async function handleRequestOtp() {
    const digits = phone.replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setError("Enter a valid 10-digit Indian mobile number starting with 6-9.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const challenge = await hopstayApi.requestOtp("PHONE", `+91${digits}`);
      setChallengeId(challenge.challengeId);
      setOtp(["", "", "", "", "", ""]);
      setStep("otp");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send OTP.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp() {
    const code = otp.join("");
    if (code.length < 4) {
      setError("Enter the OTP code sent to your phone.");
      return;
    }
    if (!challengeId) {
      setError("Request a fresh OTP first.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const tokens = await hopstayApi.verifyOtp({
        challengeId,
        code: code.padEnd(6, "0"),
        acceptTerms: true,
        acceptPrivacy: true,
      });
      await completeLogin({ ...tokens, tokenType: "Bearer", expiresInSeconds: 900 });
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "OTP verification failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogleLogin() {
    const email = window.prompt("Enter your Gmail address:", "aarav@gmail.com")?.trim();
    if (!email) return;
    setLoading(true);
    setError(null);
    try {
      const tokens = await hopstayApi.loginWithGoogle({
        email,
        displayName: email.split("@")[0],
        acceptTerms: true,
        acceptPrivacy: true,
      });
      await completeLogin({ ...tokens, tokenType: "Bearer", expiresInSeconds: 900 });
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google Sign-In failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 items-stretch bg-light-surface text-light-on-surface font-body antialiased">
      {/* Left Vibrant Visual Panel */}
      <div className="lg:col-span-6 relative overflow-hidden bg-light-primary min-h-[420px] flex flex-col justify-between p-10">
        <img
          src="https://lh3.googleusercontent.com/aida/ALJJyrBLLGFVw0d5mcoOTPJFeM0mPWqEvTGc6AxFPhLUCYcmuUwcY4Z1uQxw_2BkN5BqHjXramXpiRjmpSJMy3YBz-4oNMCwkUgk8o-DEF2w6aN0fPGfnioZgxg03vKq5VJ6iSoVBQanbhcyzh3y2VWf2UOov4FCXq6h6LY269L18AxHsty8tkBaHQwwHpTG3a83QJDYVLQ-Xd1nhxUWthnLKMKiGW3XQqAstBveMxxC5c2aDzB1XVKntQ8aM2w"
          alt="Sunlit Goa coastal fort and palms"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-light-on-background/90 via-light-primary/35 to-light-on-background/30" />

        <div className="relative z-10 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-light-surface-container-lowest/95 backdrop-blur text-light-on-surface shadow-sm"
          >
            <span className="w-2.5 h-2.5 rounded-full bg-light-primary" />
            <span className="font-headline text-headline-sm">Hopstay</span>
          </Link>
          <span className="px-3.5 py-1.5 rounded-full bg-light-secondary text-light-on-secondary font-label text-label-md">
            <span>Verified Stays &amp; Rides</span>
          </span>
        </div>

        <div className="relative z-10 space-y-4 max-w-lg">
          <div className="flex flex-wrap gap-2">
            <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur text-white font-label text-label-sm">
              Goa
            </span>
            <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur text-white font-label text-label-sm">
              Manali
            </span>
            <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur text-white font-label text-label-sm">
              Coorg
            </span>
            <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur text-white font-label text-label-sm">
              Udaipur
            </span>
          </div>
          <h2 className="font-headline text-headline-lg text-white text-balance">
            Stays, local rides, and AI trip guides in one place
          </h2>
          <p className="font-body text-body-lg text-white/90">
            Sign in with your phone or Google to unlock zero-deposit scooties and instant DigiLocker check-in.
          </p>
        </div>
      </div>

      {/* Right Auth Card */}
      <div className="lg:col-span-6 flex flex-col items-center justify-center p-10 bg-light-surface">
        <div className="w-full max-w-md space-y-6">
          <div className="space-y-1.5">
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              Welcome back
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Use your phone number or Google account to continue.
            </p>
          </div>

          <div className="rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/80 p-7 shadow-sm space-y-5">
            {/* Phone Step */}
            {step === "phone" ? (
              <div className="space-y-4">
                <label className="block space-y-1.5">
                  <span className="font-label text-label-md text-light-on-surface">
                    Phone number
                  </span>
                  <div className="flex items-center gap-2.5">
                    <div className="h-12 px-3.5 rounded-lg bg-light-surface-container-low border border-light-outline-variant/80 flex items-center shrink-0">
                      <span className="font-label text-label-lg text-light-on-surface">
                        IN +91
                      </span>
                    </div>
                    <input
                      id="web-phone-input"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="10-digit mobile number"
                      className="w-full h-12 px-4 rounded-lg bg-light-surface-container-low border border-light-outline-variant/80 font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:ring-0 focus:outline-none"
                    />
                  </div>
                </label>

                {error && (
                  <p className="rounded-lg bg-light-error-container px-3 py-2 text-xs font-semibold text-light-on-error-container">
                    {error}
                  </p>
                )}

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleRequestOtp()}
                  className="w-full h-12 rounded-full bg-gradient-to-r from-light-primary to-light-primary-container text-light-on-primary font-label text-label-lg flex items-center justify-center gap-2 shadow-sm hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-60"
                >
                  <span className="material-symbols-outlined text-[18px]">sms</span>
                  <span>{loading ? "Sending OTP..." : "Continue with Phone"}</span>
                </button>
              </div>
            ) : (
              /* OTP Step */
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-headline text-title-md text-light-on-surface">
                      Verify OTP
                    </div>
                    <div className="font-body text-body-sm text-light-on-surface-variant">
                      4-digit code sent to +91 {phone || "98204 51290"}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStep("phone")}
                    className="font-label text-label-md text-light-primary hover:underline cursor-pointer"
                  >
                    Change
                  </button>
                </div>
                <div className="grid grid-cols-6 gap-2">
                  {otp.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => {
                        otpRefs.current[index] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      aria-label={`OTP digit ${index + 1}`}
                      value={digit}
                      onChange={(e) => handleOtpChange(index, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(index, e)}
                      className="h-12 text-center rounded-lg bg-light-surface-container-low border border-light-primary font-mono text-mono-md text-light-on-surface focus:ring-0 focus:outline-none"
                    />
                  ))}
                </div>
                {error && (
                  <p className="rounded-lg bg-light-error-container px-3 py-2 text-xs font-semibold text-light-on-error-container">
                    {error}
                  </p>
                )}
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleVerifyOtp()}
                  className="w-full h-12 rounded-full bg-gradient-to-r from-light-primary to-light-primary-container text-light-on-primary font-label text-label-lg flex items-center justify-center gap-2 shadow-sm hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-60"
                >
                  <span>{loading ? "Verifying..." : "Verify & sign in"}</span>
                  <span className="material-symbols-outlined text-[18px]">
                    arrow_forward
                  </span>
                </button>
              </div>
            )}

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-light-outline-variant/70" />
              <span className="font-body text-body-sm text-light-on-surface-variant">
                or
              </span>
              <div className="h-px flex-1 bg-light-outline-variant/70" />
            </div>

            {/* Vibrant Google Button */}
            <button
              type="button"
              disabled={loading}
              onClick={() => void handleGoogleLogin()}
              className="w-full h-12 rounded-full bg-light-surface-container-lowest border border-light-outline-variant hover:border-light-primary/60 hover:bg-light-surface-container-low flex items-center justify-center gap-3 font-label text-label-lg text-light-on-surface shadow-sm transition-colors cursor-pointer disabled:opacity-60"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>
          </div>

          <div className="flex items-center justify-center gap-2 text-light-secondary">
            <span className="material-symbols-outlined text-[18px]">
              verified_user
            </span>
            <span className="font-label text-label-md">
              Instant DigiLocker KYC · Zero-deposit scooties
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { identityApi } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import { IconBike, IconCompass, IconHome } from "@/components/ui/Icons";

type OnboardingIntent = "GUEST" | "HOST" | "VEHICLE_PROVIDER";

export default function OnboardingPage() {
  const router = useRouter();
  const { isAuthenticated, profile, refreshProfile, setActiveRole } = useAuth();

  const [displayName, setDisplayName] = useState(profile?.displayName ?? "");
  const [preferredLanguage, setPreferredLanguage] = useState(
    profile?.preferredLanguage ?? "en-IN"
  );
  const [intent, setIntent] = useState<OnboardingIntent>("GUEST");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      await identityApi.updateProfile({
        displayName: displayName.trim() || undefined,
        preferredLanguage,
      });
      if (intent === "HOST" || intent === "VEHICLE_PROVIDER") {
        await identityApi.requestRole(intent);
        setActiveRole(intent);
      } else {
        setActiveRole("GUEST");
      }
      await refreshProfile();
      router.push("/account");
    } catch (err) {
      setMessage(
        err instanceof Error ? err.message : "Could not save onboarding details."
      );
    } finally {
      setSaving(false);
    }
  }

  const options: Array<{
    id: OnboardingIntent;
    title: string;
    desc: string;
    Icon: typeof IconCompass;
  }> = [
    {
      id: "GUEST",
      title: "Traveller",
      desc: "Book verified stays, rent commercial scooties/cars, and plan with AskMe AI.",
      Icon: IconCompass,
    },
    {
      id: "HOST",
      title: "Accommodation Host",
      desc: "List homestays, heritage havelis, villas, or houseboats (8% transparent commission).",
      Icon: IconHome,
    },
    {
      id: "VEHICLE_PROVIDER",
      title: "Commercial Ride Partner",
      desc: "List yellow-plate scooties, bikes & self-drive cars (0% launch commission).",
      Icon: IconBike,
    },
  ];

  return (
    <main className="min-h-screen bg-[#F7F5F0] px-4 py-10">
      <div className="mx-auto max-w-[640px]">
        <div className="mb-6 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-[#19382F] font-serif text-lg font-bold italic text-white">
              t
            </span>
            <span className="text-[15px] font-bold tracking-tight text-[#19382F]">
              Indian Travelgo
            </span>
          </Link>
          <Badge tone="terracotta">Step 2 of 2 · Profile & Role</Badge>
        </div>

        <Card className="rounded-[24px] p-6 sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-[#19382F]">
            Personalize your Travelgo experience
          </h1>
          <p className="mt-1 text-sm text-[#68746E]">
            One account can hold multiple roles. You can switch modes anytime.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#40574F]">
                  Full Name
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full rounded-[12px] border border-[#DDDCD3] bg-white px-3.5 py-2.5 text-sm text-[#19382F] outline-none focus:border-[#19382F]"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#40574F]">
                  Preferred Language
                </label>
                <select
                  value={preferredLanguage}
                  onChange={(e) => setPreferredLanguage(e.target.value)}
                  className="w-full rounded-[12px] border border-[#DDDCD3] bg-white px-3.5 py-2.5 text-sm text-[#19382F] outline-none focus:border-[#19382F]"
                >
                  <option value="en-IN">English (India)</option>
                  <option value="hi-IN">Hindi (हिन्दी)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-2.5 block text-xs font-semibold uppercase tracking-wider text-[#40574F]">
                How will you use Indian Travelgo?
              </label>
              <div className="grid gap-3">
                {options.map(({ id, title, desc, Icon }) => {
                  const selected = intent === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setIntent(id)}
                      className={`flex items-start gap-3.5 rounded-[16px] border p-4 text-left transition cursor-pointer ${
                        selected
                          ? "border-[#BC654A] bg-[#F1DED5]/45"
                          : "border-[#DDDCD3] bg-white hover:bg-[#F7F5F0]"
                      }`}
                    >
                      <span
                        className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full ${
                          selected
                            ? "bg-[#BC654A] text-white"
                            : "bg-[#EBE8DF] text-[#19382F]"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-[#19382F]">{title}</p>
                        <p className="mt-0.5 text-xs text-[#68746E]">{desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {message && (
              <p className="rounded-[12px] bg-[#B83A3A]/10 px-3.5 py-2.5 text-xs font-medium text-[#B83A3A]">
                {message}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Link
                href="/"
                className="text-sm font-semibold text-[#68746E] hover:text-[#19382F]"
              >
                Skip for now
              </Link>
              <Button type="submit" disabled={saving}>
                {saving
                  ? "Saving..."
                  : isAuthenticated
                  ? "Save & Continue"
                  : "Sign in to Continue"}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </main>
  );
}

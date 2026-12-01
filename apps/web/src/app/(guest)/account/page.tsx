"use client";

import React, { useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { useAuth } from "@/lib/auth-context";
import { ActiveRole, identityApi } from "@/lib/api";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import { IconShieldCheck } from "@/components/ui/Icons";

export default function AccountPage() {
  const {
    isAuthenticated,
    isLoading,
    profile,
    roles,
    activeRole,
    setActiveRole,
    refreshProfile,
  } = useAuth();
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleRoleRequest(role: "HOST" | "VEHICLE_PROVIDER") {
    setBusy(true);
    setStatusMsg(null);
    try {
      await identityApi.requestRole(role);
      await refreshProfile();
      setStatusMsg(`Requested ${role === "HOST" ? "Host" : "Ride Partner"} role.`);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Could not submit role request.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F5F0]">
      <SiteHeader />

      <main className="mx-auto max-w-[960px] px-5 py-8 md:px-8">
        {isLoading ? (
          <Card className="p-8 text-sm text-[#68746E]">Loading your profile...</Card>
        ) : !isAuthenticated ? (
          <Card dark className="p-8">
            <h1 className="text-2xl font-bold text-white">
              Sign in to manage your Travelgo account
            </h1>
            <p className="mt-2 text-sm text-[#DDDCD3]">
              Access your trips, KYC verification status, and host or commercial ride partner modes.
            </p>
            <div className="mt-5">
              <Link href="/login">
                <Button>Log in or sign up</Button>
              </Link>
            </div>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-[1.1fr_0.9fr]">
            {/* Left: Profile & Active Mode */}
            <div className="space-y-6">
              <Card dark className="p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Badge tone="terracotta">Active Mode: {activeRole}</Badge>
                    <h1 className="mt-3 text-2xl font-bold text-white">
                      {profile?.displayName ?? "Indian Travelgo Member"}
                    </h1>
                    <p className="mt-1 text-xs text-[#DDDCD3]">
                      {profile?.phone ?? profile?.email ?? "Verified Member"}
                    </p>
                  </div>
                  <Link href="/onboarding">
                    <Button variant="outline" className="text-xs">
                      Edit Profile
                    </Button>
                  </Link>
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  {(["GUEST", "HOST", "VEHICLE_PROVIDER"] as ActiveRole[]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setActiveRole(r)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                        activeRole === r
                          ? "bg-[#BC654A] text-white"
                          : "bg-white/10 text-[#F7F5F0] hover:bg-white/20"
                      }`}
                    >
                      {r === "GUEST"
                        ? "Traveller Mode"
                        : r === "HOST"
                        ? "Host Mode"
                        : "Ride Partner Mode"}
                    </button>
                  ))}
                </div>
              </Card>

              <Card className="p-6">
                <h2 className="text-lg font-bold text-[#19382F]">
                  Roles & Partner Onboarding
                </h2>
                <p className="mt-1 text-xs text-[#68746E]">
                  Assigned roles: {roles.join(", ") || "GUEST"}
                </p>

                <div className="mt-4 flex flex-wrap gap-3">
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() => void handleRoleRequest("HOST")}
                  >
                    Request Host Role
                  </Button>
                  <Button
                    variant="outline"
                    disabled={busy}
                    onClick={() => void handleRoleRequest("VEHICLE_PROVIDER")}
                  >
                    Request Ride Partner Role
                  </Button>
                </div>

                {statusMsg && (
                  <p className="mt-3 text-xs font-semibold text-[#52765B]">
                    {statusMsg}
                  </p>
                )}
              </Card>
            </div>

            {/* Right: KYC & DPDP Compliance */}
            <div className="space-y-6">
              <Card className="p-6">
                <div className="flex items-center gap-2 text-[#19382F]">
                  <IconShieldCheck className="h-5 w-5 text-[#52765B]" />
                  <h2 className="text-lg font-bold">Trust & KYC Readiness</h2>
                </div>
                <ul className="mt-4 space-y-3 text-sm">
                  <li className="flex items-center justify-between border-b border-[#EBE8DF] pb-2.5">
                    <span className="text-[#40574F]">Phone / Email OTP</span>
                    <Badge tone="success">Verified</Badge>
                  </li>
                  <li className="flex items-center justify-between border-b border-[#EBE8DF] pb-2.5">
                    <span className="text-[#40574F]">Aadhaar (Masked Last-4)</span>
                    <Badge tone="neutral">Pending Phase 2 KYC</Badge>
                  </li>
                  <li className="flex items-center justify-between">
                    <span className="text-[#40574F]">Driving License (Rides)</span>
                    <Badge tone="neutral">Required at Ride Checkout</Badge>
                  </li>
                </ul>
              </Card>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

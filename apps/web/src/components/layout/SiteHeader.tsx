"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { ActiveRole } from "@/lib/api";
import {
  IconBike,
  IconCompass,
  IconHome,
  IconMenu,
  IconSparkles,
  IconUser,
} from "@/components/ui/Icons";

type Pillar = "stays" | "rides" | "explore";

export function SiteHeader({
  activePillar = "stays",
  onPillarChange,
}: {
  activePillar?: Pillar;
  onPillarChange?: (pillar: Pillar) => void;
}) {
  const router = useRouter();
  const { isAuthenticated, profile, activeRole, setActiveRole, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const pillars: Array<{ id: Pillar; label: string; Icon: typeof IconHome }> = [
    { id: "stays", label: "Stays", Icon: IconHome },
    { id: "rides", label: "Rides", Icon: IconBike },
    { id: "explore", label: "Explore", Icon: IconCompass },
  ];

  const roleLabels: Record<ActiveRole, string> = {
    GUEST: "Traveller",
    HOST: "Host",
    VEHICLE_PROVIDER: "Ride Partner",
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#DDDCD3] bg-[#F7F4EF]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-4 px-5 py-3.5 md:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-[#172B3A] font-serif text-lg font-bold italic text-white">
            t
          </span>
          <span className="text-[15px] font-bold tracking-tight text-[#172B3A]">
            Indian Travelgo
          </span>
        </Link>

        {/* Airbnb-style Tri-Pillar Switcher */}
        <nav
          aria-label="Marketplace Pillars"
          className="hidden items-center gap-1 rounded-full border border-[#DDDCD3] bg-white p-1 shadow-xs md:flex"
        >
          {pillars.map(({ id, label, Icon }) => {
            const active = activePillar === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  onPillarChange?.(id);
                  if (id === "rides") router.push("/rides");
                  else if (id === "stays") router.push("/");
                  else router.push("/search");
                }}
                className={`flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition cursor-pointer ${
                  active
                    ? "bg-[#172B3A] text-white"
                    : "text-[#2C4558] hover:bg-[#F7F4EF]"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="relative flex items-center gap-3">
          <Link
            href="/onboarding"
            className="hidden rounded-full px-3.5 py-2 text-xs font-semibold text-[#2C4558] transition hover:bg-[#E5E9E8]/70 lg:inline-flex"
          >
            Become a Host / Partner
          </Link>

          <Link
            href="/askme"
            className="hidden items-center gap-1.5 rounded-full bg-[#FDE7DF] px-3 py-1.5 text-xs font-semibold text-[#C74723] hover:bg-[#F36B45]/20 sm:inline-flex"
          >
            <IconSparkles className="h-3.5 w-3.5" />
            AskMe AI
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-label="Account menu"
            className="flex items-center gap-2.5 rounded-full border border-[#DDDCD3] bg-white px-3 py-1.5 shadow-xs transition hover:shadow-sm cursor-pointer"
          >
            <IconMenu className="h-4 w-4 text-[#172B3A]" />
            <span className="grid h-7 w-7 place-items-center rounded-full bg-[#172B3A] text-xs font-bold text-white">
              {isAuthenticated && profile?.displayName ? (
                profile.displayName.charAt(0).toUpperCase()
              ) : (
                <IconUser className="h-3.5 w-3.5" />
              )}
            </span>
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-12 z-50 w-64 rounded-[20px] border border-[#DDDCD3] bg-white p-2 shadow-[0_8px_28px_rgba(25,56,47,0.12)]">
              {isAuthenticated ? (
                <>
                  <div className="border-b border-[#E5E9E8] px-3 py-2.5">
                    <p className="text-sm font-bold text-[#172B3A]">
                      {profile?.displayName ?? "Traveller"}
                    </p>
                    <p className="text-xs text-[#5B6A74]">
                      Mode: {roleLabels[activeRole]}
                    </p>
                  </div>
                  <div className="py-1.5">
                    <p className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#5B6A74]">
                      Switch Mode
                    </p>
                    {(["GUEST", "HOST", "VEHICLE_PROVIDER"] as ActiveRole[]).map(
                      (role) => (
                        <button
                          key={role}
                          type="button"
                          onClick={() => {
                            setActiveRole(role);
                            setMenuOpen(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-[12px] px-3 py-2 text-left text-sm font-medium transition cursor-pointer ${
                            activeRole === role
                              ? "bg-[#FDE7DF] font-semibold text-[#F36B45]"
                              : "text-[#172B3A] hover:bg-[#F7F4EF]"
                          }`}
                        >
                          <span>{roleLabels[role]}</span>
                          {activeRole === role && <span>Active</span>}
                        </button>
                      )
                    )}
                  </div>
                  <div className="border-t border-[#E5E9E8] pt-1.5">
                    <Link
                      href="/wishlist"
                      onClick={() => setMenuOpen(false)}
                      className="block rounded-[12px] px-3 py-2 text-sm font-medium text-[#172B3A] hover:bg-[#F7F4EF]"
                    >
                      Saved Wishlist
                    </Link>
                    <Link
                      href="/trips"
                      onClick={() => setMenuOpen(false)}
                      className="block rounded-[12px] px-3 py-2 text-sm font-medium text-[#172B3A] hover:bg-[#F7F4EF]"
                    >
                      Trips & Travel Passes
                    </Link>
                    <Link
                      href="/host/dashboard"
                      onClick={() => setMenuOpen(false)}
                      className="block rounded-[12px] px-3 py-2 text-sm font-medium text-[#172B3A] hover:bg-[#F7F4EF]"
                    >
                      Host Partner Portal
                    </Link>
                    <Link
                      href="/vendor/dashboard"
                      onClick={() => setMenuOpen(false)}
                      className="block rounded-[12px] px-3 py-2 text-sm font-medium text-[#172B3A] hover:bg-[#F7F4EF]"
                    >
                      Local Vendor Portal
                    </Link>
                    <Link
                      href="/admin/moderation"
                      onClick={() => setMenuOpen(false)}
                      className="block rounded-[12px] px-3 py-2 text-sm font-medium text-[#172B3A] hover:bg-[#F7F4EF]"
                    >
                      Admin Moderation
                    </Link>
                    <Link
                      href="/account"
                      onClick={() => setMenuOpen(false)}
                      className="block rounded-[12px] px-3 py-2 text-sm font-medium text-[#172B3A] hover:bg-[#F7F4EF]"
                    >
                      Profile & Account
                    </Link>
                    <Link
                      href="/onboarding"
                      onClick={() => setMenuOpen(false)}
                      className="block rounded-[12px] px-3 py-2 text-sm font-medium text-[#172B3A] hover:bg-[#F7F4EF]"
                    >
                      Partner Onboarding
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        void signOut();
                      }}
                      className="mt-1 block w-full rounded-[12px] px-3 py-2 text-left text-sm font-semibold text-[#B83A3A] hover:bg-[#F7F4EF] cursor-pointer"
                    >
                      Sign out
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-1 p-1">
                  <Link
                    href="/login"
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-[12px] bg-[#F36B45] px-3 py-2.5 text-center text-sm font-semibold text-white hover:bg-[#a6553c]"
                  >
                    Log in or sign up
                  </Link>
                  <Link
                    href="/onboarding"
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-[12px] px-3 py-2 text-sm font-medium text-[#172B3A] hover:bg-[#F7F4EF]"
                  >
                    Become a Host / Ride Partner
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

"use client";

import React, { useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import {
  IconArrowRight,
  IconBike,
  IconCompass,
  IconHome,
  IconShieldCheck,
  IconSparkles,
} from "@/components/ui/Icons";
import { useAuth } from "@/lib/auth-context";

export default function HomePage() {
  const [pillar, setPillar] = useState<"stays" | "rides" | "explore">("stays");
  const { isAuthenticated, profile } = useAuth();

  const pillarContent = {
    stays: {
      eyebrow: "Verified Indian Stays",
      headline: "Heritage havelis, homestays & coastal villas.",
      sub: "Transparent INR pricing, GST 9(5) clarity, and verified hosts across India.",
      searchHint: "Where in India? · Check-in – Check-out · Guests",
    },
    rides: {
      eyebrow: "Commercial Yellow-Plate Rides",
      headline: "Legal scooties, bikes & self-drive cars.",
      sub: "100% commercial-plate operators with 4-photo digital handover & refundable deposit.",
      searchHint: "Pickup city or hub · Pickup – Return · Vehicle type",
    },
    explore: {
      eyebrow: "Zero-Junk Local Discovery",
      headline: "Curated beaches, forts & AskMe AI plans.",
      sub: "Grounded strictly in our verified Indian destination catalog — never hallucinated.",
      searchHint: "Search Goa, Jaipur, Udaipur, Manali...",
    },
  }[pillar];

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#19382F]">
      <SiteHeader activePillar={pillar} onPillarChange={setPillar} />

      <main className="mx-auto max-w-[1360px] px-5 py-8 md:px-8 md:py-12">
        {/* Airbnb-style Search Pill Preview */}
        <div className="mx-auto mb-10 max-w-[760px]">
          <div className="flex flex-col items-stretch justify-between gap-3 rounded-[28px] border border-[#DDDCD3] bg-white p-2.5 pl-6 shadow-[0_8px_28px_rgba(25,56,47,0.08)] sm:flex-row sm:items-center sm:rounded-full">
            <div className="text-left">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#BC654A]">
                {pillarContent.eyebrow}
              </p>
              <p className="text-sm font-medium text-[#40574F]">
                {pillarContent.searchHint}
              </p>
            </div>
            <Link href={isAuthenticated ? "/account" : "/login"}>
              <Button className="w-full sm:w-auto">
                {isAuthenticated ? "My Account" : "Get Started"}
                <IconArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>

        {/* Scapia × Airbnb Hero Split */}
        <section className="grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <Badge tone="terracotta">Stay · Explore · Ride · Discover</Badge>
            <h1 className="mt-4 font-serif text-4xl leading-tight font-bold tracking-tight text-[#19382F] sm:text-5xl">
              {pillarContent.headline}
            </h1>
            <p className="mt-4 max-w-[540px] text-base leading-relaxed text-[#40574F]">
              {pillarContent.sub}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              {isAuthenticated ? (
                <Link href="/account">
                  <Button variant="ink">
                    Continue as {profile?.displayName ?? "Traveller"}
                  </Button>
                </Link>
              ) : (
                <Link href="/login">
                  <Button>Log in with +91 OTP</Button>
                </Link>
              )}
              <Link href="/onboarding">
                <Button variant="outline">Become a Host / Ride Partner</Button>
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap gap-6 border-t border-[#DDDCD3] pt-6 text-xs font-medium text-[#68746E]">
              <span className="inline-flex items-center gap-1.5">
                <IconShieldCheck className="h-4 w-4 text-[#52765B]" />
                DPDP Act 2023 Compliant
              </span>
              <span className="inline-flex items-center gap-1.5">
                <IconSparkles className="h-4 w-4 text-[#BC654A]" />
                AskMe AI Grounded Concierge
              </span>
              <span className="inline-flex items-center gap-1.5">
                <IconBike className="h-4 w-4 text-[#19382F]" />
                0% Launch Commission on Rides
              </span>
            </div>
          </div>

          {/* Scapia-style Matte Travel Card Preview */}
          <Card dark className="rounded-[24px] p-7 shadow-[0_8px_28px_rgba(25,56,47,0.16)]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-widest text-[#F1DED5]">
                Indian Travelgo Pass
              </span>
              <Badge tone="success">Phase 1 Active</Badge>
            </div>
            <h2 className="mt-5 font-serif text-2xl font-bold text-white">
              One Identity. Every Journey.
            </h2>
            <p className="mt-2 text-sm text-[#DDDCD3]">
              Switch seamlessly between Traveller, Accommodation Host, and Commercial Ride Partner from one verified account.
            </p>

            <div className="mt-6 grid grid-cols-3 gap-3">
              {[
                { label: "Stays", desc: "8% Host Fee", Icon: IconHome },
                { label: "Rides", desc: "Yellow-Plate", Icon: IconBike },
                { label: "Explore", desc: "Internal GIS", Icon: IconCompass },
              ].map(({ label, desc, Icon }) => (
                <div
                  key={label}
                  className="rounded-[16px] border border-white/15 bg-white/5 p-3.5"
                >
                  <Icon className="h-5 w-5 text-[#F1DED5]" />
                  <p className="mt-2 text-sm font-bold text-white">{label}</p>
                  <p className="text-[11px] text-[#DDDCD3]">{desc}</p>
                </div>
              ))}
            </div>
          </Card>
        </section>
      </main>
    </div>
  );
}

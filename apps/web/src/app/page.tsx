"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SearchPill } from "@/components/location/SearchPill";
import { CategoryRail } from "@/components/location/CategoryRail";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import {
  CURATED_DESTINATIONS,
  CURATED_STAYS_PREVIEW,
  formatPaiseToInr,
} from "@/lib/location-api";

export default function HomePage() {
  const [pillar, setPillar] = useState<"stays" | "rides" | "explore">("stays");
  const [category, setCategory] = useState("All Stays");

  const filteredStays = useMemo(() => {
    if (category === "All Stays") return CURATED_STAYS_PREVIEW;
    return CURATED_STAYS_PREVIEW.filter(
      (s) => s.category === category || s.trustBadge === category
    );
  }, [category]);

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#19382F]">
      <SiteHeader activePillar={pillar} onPillarChange={setPillar} />

      <main className="mx-auto max-w-[1360px] px-5 py-7 md:px-8">
        {/* Airbnb-style Collapsing Search Pill */}
        <section className="mb-8">
          <SearchPill pillar={pillar} />
        </section>

        {/* Horizontal Category Rail */}
        <section className="mb-8">
          <CategoryRail selected={category} onSelect={setCategory} />
        </section>

        {/* Scapia-style Featured Indian Destinations */}
        <section className="mb-10">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-[#19382F]">
                Explore Iconic Indian Destinations
              </h2>
              <p className="text-xs text-[#68746E]">
                Zero-cost internal PostGIS guides · Goa, Udaipur, Jaipur & Manali
              </p>
            </div>
            <Link
              href="/search"
              className="text-xs font-bold text-[#BC654A] hover:underline"
            >
              Open Split Map View →
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CURATED_DESTINATIONS.map((dest) => (
              <Link key={dest.id} href={`/destinations/${dest.slug}`}>
                <Card dark className="h-full rounded-[20px] p-5 transition hover:-translate-y-0.5">
                  <Badge tone="terracotta">{dest.bestSeason}</Badge>
                  <h3 className="mt-3 text-base font-bold text-white">
                    {dest.name}
                  </h3>
                  <p className="mt-1 text-xs text-[#DDDCD3]">{dest.tagline}</p>
                  <p className="mt-4 text-xs font-semibold text-[#F1DED5] tabular-nums">
                    From {formatPaiseToInr(dest.startingPricePaise)} / night
                  </p>
                </Card>
              </Link>
            ))}
          </div>
        </section>

        {/* Airbnb-style Stay Grid */}
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold tracking-tight text-[#19382F]">
              Curated Stays ({filteredStays.length})
            </h2>
            <Link href="/search">
              <Button variant="outline" className="text-xs">
                Show on Map
              </Button>
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {filteredStays.map((stay) => (
              <Link key={stay.id} href={`/destinations/${stay.destinationSlug}`}>
                <Card className="overflow-hidden rounded-[20px] transition hover:shadow-md">
                  <div
                    className={`aspect-[4/3] w-full bg-gradient-to-br ${stay.gradient} p-3.5`}
                  >
                    <Badge tone="neutral">{stay.trustBadge}</Badge>
                  </div>
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#19382F]">
                        {stay.title}
                      </h3>
                      <span className="text-xs font-bold">
                        ★ {stay.rating.toFixed(2)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#68746E]">
                      {stay.locationLabel}
                    </p>
                    <p className="mt-3 text-sm font-bold text-[#19382F] tabular-nums">
                      {formatPaiseToInr(stay.pricePerNightPaise)}{" "}
                      <span className="text-xs font-normal text-[#68746E]">
                        / night
                      </span>
                    </p>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

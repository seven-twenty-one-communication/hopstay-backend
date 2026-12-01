"use client";

import React, { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SearchPill } from "@/components/location/SearchPill";
import { CategoryRail } from "@/components/location/CategoryRail";
import { FreeMapAdapter } from "@/components/location/FreeMapAdapter";
import { Badge, Card } from "@/components/ui/Primitives";
import {
  CURATED_STAYS_PREVIEW,
  formatPaiseToInr,
} from "@/lib/location-api";

function SearchResultsContent() {
  const searchParams = useSearchParams();
  const query = searchParams.get("q") ?? "";
  const [category, setCategory] = useState("All Stays");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>([]);

  const filteredStays = useMemo(() => {
    return CURATED_STAYS_PREVIEW.filter((stay) => {
      const matchesCat =
        category === "All Stays" ||
        stay.category === category ||
        stay.trustBadge === category;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        stay.title.toLowerCase().includes(q) ||
        stay.locationLabel.toLowerCase().includes(q) ||
        stay.destinationSlug.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [category, query]);

  const toggleSave = (id: string) => {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <main className="mx-auto max-w-[1360px] px-5 py-6 md:px-8">
      <div className="mb-6">
        <SearchPill initialQuery={query} pillar="stays" />
      </div>

      <div className="mb-5">
        <CategoryRail selected={category} onSelect={setCategory} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.25fr_0.95fr]">
        {/* Left 60%: Listing Cards */}
        <div>
          <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-[#5B6A74]">
            {filteredStays.length} verified stays{" "}
            {query ? `matching "${query}"` : "across India"}
          </p>

          <div className="grid gap-5 sm:grid-cols-2">
            {filteredStays.map((stay) => {
              const isSaved = savedIds.includes(stay.id);
              const isActive = activeId === stay.id;
              return (
                <div
                  key={stay.id}
                  onMouseEnter={() => setActiveId(stay.id)}
                  className="group"
                >
                  <Card
                    className={`overflow-hidden rounded-[20px] transition ${
                      isActive ? "ring-2 ring-[#F36B45]" : ""
                    }`}
                  >
                    <div
                      className={`relative aspect-[4/3] w-full bg-gradient-to-br ${stay.gradient} p-4`}
                    >
                      <div className="flex items-start justify-between">
                        <Badge tone="neutral">{stay.trustBadge}</Badge>
                        <button
                          type="button"
                          onClick={() => toggleSave(stay.id)}
                          aria-label="Save to wishlist"
                          className={`grid h-8 w-8 place-items-center rounded-full text-sm transition cursor-pointer ${
                            isSaved
                              ? "bg-[#F36B45] text-white"
                              : "bg-black/35 text-white hover:bg-black/55"
                          }`}
                        >
                          {isSaved ? "♥" : "♡"}
                        </button>
                      </div>
                    </div>

                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link
                            href={`/stays/${stay.slug}`}
                            className="text-sm font-bold text-[#172B3A] hover:text-[#F36B45]"
                          >
                            {stay.title}
                          </Link>
                          <p className="text-xs text-[#5B6A74]">
                            {stay.locationLabel}
                          </p>
                        </div>
                        <span className="text-xs font-bold text-[#172B3A]">
                          ★ {stay.rating.toFixed(2)}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <p className="text-sm font-bold text-[#172B3A] tabular-nums">
                          {formatPaiseToInr(stay.pricePerNightPaise)}{" "}
                          <span className="text-xs font-normal text-[#5B6A74]">
                            / night
                          </span>
                        </p>
                        <Link
                          href={`/destinations/${stay.destinationSlug}`}
                          className="text-xs font-semibold text-[#F36B45] hover:underline"
                        >
                          Area Guide →
                        </Link>
                      </div>
                    </div>
                  </Card>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right 40%: Sticky Free Map */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <FreeMapAdapter
            markers={filteredStays.map((s) => ({
              id: s.id,
              title: s.title,
              subtitle: s.locationLabel,
              pricePaise: s.pricePerNightPaise,
              latitude: s.latitude,
              longitude: s.longitude,
            }))}
            activeId={activeId}
            onSelect={setActiveId}
          />
        </div>
      </div>
    </main>
  );
}

export default function SearchPage() {
  return (
    <div className="min-h-screen bg-[#F7F4EF]">
      <SiteHeader activePillar="stays" />
      <Suspense
        fallback={
          <div className="mx-auto max-w-[1360px] p-8 text-sm text-[#5B6A74]">
            Loading internal search...
          </div>
        }
      >
        <SearchResultsContent />
      </Suspense>
    </div>
  );
}

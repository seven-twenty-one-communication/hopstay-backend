"use client";

import React, { useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import { CURATED_STAYS_PREVIEW, formatPaiseToInr } from "@/lib/location-api";

export default function WishlistPage() {
  const [savedIds, setSavedIds] = useState<string[]>([
    CURATED_STAYS_PREVIEW[0].id,
    CURATED_STAYS_PREVIEW[1].id,
  ]);

  const savedStays = CURATED_STAYS_PREVIEW.filter((s) =>
    savedIds.includes(s.id)
  );

  return (
    <div className="min-h-screen bg-[#F7F4EF]">
      <SiteHeader />

      <main className="mx-auto max-w-[1100px] px-5 py-8 md:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="font-serif text-3xl font-bold text-[#172B3A]">
              Saved Wishlist
            </h1>
            <p className="text-xs text-[#5B6A74]">
              Your shortlisted Indian stays ready for booking.
            </p>
          </div>
          <Link href="/search">
            <Button variant="outline" className="text-xs">
              Explore More Stays
            </Button>
          </Link>
        </div>

        {savedStays.length === 0 ? (
          <Card className="p-8 text-center">
            <p className="text-base font-bold text-[#172B3A]">
              Your wishlist is empty
            </p>
            <p className="mt-1 text-xs text-[#5B6A74]">
              Tap the heart icon on any stay card to save it here.
            </p>
          </Card>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {savedStays.map((stay) => (
              <Card key={stay.id} className="overflow-hidden rounded-[20px]">
                <div
                  className={`aspect-[4/3] w-full bg-gradient-to-br ${stay.gradient} p-4`}
                >
                  <div className="flex justify-between">
                    <Badge tone="neutral">{stay.trustBadge}</Badge>
                    <button
                      type="button"
                      onClick={() =>
                        setSavedIds((prev) => prev.filter((id) => id !== stay.id))
                      }
                      className="grid h-8 w-8 place-items-center rounded-full bg-[#F36B45] text-sm text-white cursor-pointer"
                    >
                      ♥
                    </button>
                  </div>
                </div>
                <div className="p-4">
                  <Link
                    href={`/stays/${stay.slug}`}
                    className="text-sm font-bold text-[#172B3A] hover:text-[#F36B45]"
                  >
                    {stay.title}
                  </Link>
                  <p className="text-xs text-[#5B6A74]">{stay.locationLabel}</p>
                  <p className="mt-3 text-sm font-bold text-[#172B3A] tabular-nums">
                    {formatPaiseToInr(stay.pricePerNightPaise)} / night
                  </p>
                </div>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

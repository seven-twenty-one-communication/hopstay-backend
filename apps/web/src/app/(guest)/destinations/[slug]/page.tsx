"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { FreeMapAdapter } from "@/components/location/FreeMapAdapter";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import {
  DestinationDetail,
  formatPaiseToInr,
  locationApi,
} from "@/lib/location-api";

export default function DestinationGuidePage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug ?? "baga-beach-goa";
  const [detail, setDetail] = useState<DestinationDetail | null>(null);
  const [activeAttractionId, setActiveAttractionId] = useState<string | null>(
    null
  );

  useEffect(() => {
    let active = true;
    void locationApi.getDestinationBySlug(slug).then((data) => {
      if (active) setDetail(data);
    });
    return () => {
      active = false;
    };
  }, [slug]);

  return (
    <div className="min-h-screen bg-[#F7F5F0]">
      <SiteHeader activePillar="explore" />

      <main className="mx-auto max-w-[1200px] px-5 py-8 md:px-8">
        {!detail ? (
          <Card className="p-8 text-sm text-[#68746E]">
            Loading curated destination guide...
          </Card>
        ) : (
          <div className="space-y-8">
            {/* Scapia-style Editorial Hero Card */}
            <Card dark className="rounded-[24px] p-7 md:p-10">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <Badge tone="terracotta">
                  {detail.destination.cityName}, {detail.destination.stateName}
                </Badge>
                <span className="text-xs font-semibold text-[#DDDCD3]">
                  Best Season: {detail.destination.bestSeason}
                </span>
              </div>

              <h1 className="mt-4 font-serif text-3xl font-bold text-white md:text-4xl">
                {detail.destination.name}
              </h1>
              <p className="mt-2 max-w-[680px] text-sm leading-relaxed text-[#DDDCD3]">
                {detail.destination.tagline}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-5">
                <div>
                  <span className="text-xs text-[#DDDCD3]">
                    Verified stays starting from
                  </span>
                  <p className="text-xl font-bold text-white tabular-nums">
                    {formatPaiseToInr(detail.destination.startingPricePaise)}
                    <span className="text-xs font-normal text-[#DDDCD3]">
                      {" "}
                      / night
                    </span>
                  </p>
                </div>

                <Link
                  href={`/search?q=${encodeURIComponent(
                    detail.destination.cityName
                  )}`}
                >
                  <Button>Browse Stays Here</Button>
                </Link>
              </div>
            </Card>

            {/* Nearby Attractions + Free Map */}
            <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-[#19382F]">
                  Curated Attractions Nearby
                </h2>
                {detail.nearbyAttractions.map((spot) => (
                  <div
                    key={spot.id}
                    onMouseEnter={() => setActiveAttractionId(spot.id)}
                  >
                    <Card
                      className={`p-5 transition ${
                        activeAttractionId === spot.id
                          ? "ring-2 ring-[#BC654A]"
                          : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <Badge tone="neutral">{spot.category}</Badge>
                          <h3 className="mt-2 text-base font-bold text-[#19382F]">
                            {spot.name}
                          </h3>
                        </div>
                        {spot.distanceKm !== null && (
                          <span className="text-xs font-semibold text-[#52765B]">
                            {spot.distanceKm} km away
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-[#40574F]">
                        {spot.description}
                      </p>
                      <p className="mt-2 text-xs font-semibold text-[#BC654A]">
                        Famous for: {spot.famousFor}
                      </p>
                    </Card>
                  </div>
                ))}
              </div>

              <div>
                <h2 className="mb-4 text-xl font-bold text-[#19382F]">
                  Area Map (Internal Coordinates)
                </h2>
                <FreeMapAdapter
                  markers={detail.nearbyAttractions.map((a) => ({
                    id: a.id,
                    title: a.name,
                    subtitle: a.category,
                    latitude: a.latitude,
                    longitude: a.longitude,
                  }))}
                  activeId={activeAttractionId}
                  onSelect={setActiveAttractionId}
                />
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

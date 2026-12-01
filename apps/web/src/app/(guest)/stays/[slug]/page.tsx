"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { FreeMapAdapter } from "@/components/location/FreeMapAdapter";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import { formatPaiseToInr } from "@/lib/location-api";
import {
  calculateStayBreakdown,
  stayBookingApi,
  StayDetailDto,
} from "@/lib/booking-api";

export default function StayDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = params?.slug ?? "casa-mariposa-baga";

  const [stay, setStay] = useState<StayDetailDto | null>(null);
  const [checkInDate, setCheckInDate] = useState("2026-12-20");
  const [checkOutDate, setCheckOutDate] = useState("2026-12-23");
  const [guestsCount, setGuestsCount] = useState(2);
  const [reserving, setReserving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void stayBookingApi.getStayBySlug(slug).then((data) => {
      if (active) setStay(data);
    });
    return () => {
      active = false;
    };
  }, [slug]);

  const nights = useMemo(() => {
    const start = new Date(checkInDate);
    const end = new Date(checkOutDate);
    const diff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 1;
  }, [checkInDate, checkOutDate]);

  const breakdown = useMemo(() => {
    if (!stay) return null;
    return calculateStayBreakdown(
      stay.summary.basePricePaise,
      stay.summary.cleaningFeePaise,
      nights
    );
  }, [stay, nights]);

  async function handleReserve() {
    if (!stay || !breakdown) return;
    if (new Date(checkOutDate) <= new Date(checkInDate)) {
      setError("Check-out date must be after check-in date.");
      return;
    }
    setReserving(true);
    setError(null);
    try {
      const booking = await stayBookingApi.createStayBooking({
        propertyId: stay.summary.id,
        propertyTitle: stay.summary.title,
        locationLabel: stay.summary.locationLabel,
        basePricePaise: stay.summary.basePricePaise,
        cleaningFeePaise: stay.summary.cleaningFeePaise,
        checkInDate,
        checkOutDate,
        nights,
        guestsCount,
      });
      router.push(`/checkout/${booking.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not hold dates.");
    } finally {
      setReserving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F4EF]">
      <SiteHeader activePillar="stays" />

      <main className="mx-auto max-w-[1200px] px-5 py-8 md:px-8">
        {!stay ? (
          <Card className="p-8 text-sm text-[#5B6A74]">Loading stay details...</Card>
        ) : (
          <div className="space-y-8">
            {/* Title & Trust Row */}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="terracotta">{stay.summary.trustBadge}</Badge>
                <Badge tone="neutral">{stay.summary.categoryLabel}</Badge>
                <span className="text-xs font-bold text-[#172B3A]">
                  ★ {stay.summary.ratingAvg.toFixed(2)} ({stay.summary.reviewCount} reviews)
                </span>
              </div>
              <h1 className="mt-3 font-serif text-3xl font-bold text-[#172B3A]">
                {stay.summary.title}
              </h1>
              <p className="mt-1 text-sm text-[#5B6A74]">
                {stay.summary.locationLabel} · Up to {stay.summary.maxGuests} guests ·{" "}
                {stay.bedrooms} bedrooms · {stay.bathrooms} bathrooms
              </p>
            </div>

            {/* Airbnb-style 5-Tile Bento Gallery */}
            <div className="grid gap-3 md:grid-cols-4 md:grid-rows-2">
              <div className="min-h-[260px] rounded-[20px] bg-gradient-to-br from-[#172B3A] via-[#2C4558] to-[#F36B45] p-5 md:col-span-2 md:row-span-2">
                <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-[#172B3A]">
                  Verified Stay Gallery
                </span>
              </div>
              <div className="min-h-[124px] rounded-[16px] bg-[#2C4558]" />
              <div className="min-h-[124px] rounded-[16px] bg-[#FDE7DF]" />
              <div className="min-h-[124px] rounded-[16px] bg-[#E5E9E8]" />
              <div className="min-h-[124px] rounded-[16px] bg-[#172B3A]/85" />
            </div>

            {/* Main Content + Sticky Booking Rail */}
            <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
              <div className="space-y-6">
                <Card className="p-6">
                  <h2 className="text-lg font-bold text-[#172B3A]">About this stay</h2>
                  <p className="mt-2 text-sm leading-relaxed text-[#2C4558]">
                    {stay.description}
                  </p>
                </Card>

                <Card className="p-6">
                  <h2 className="text-lg font-bold text-[#172B3A]">Amenities</h2>
                  <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                    {stay.amenities.map((item) => (
                      <div
                        key={item}
                        className="rounded-[12px] bg-[#F7F4EF] px-3.5 py-2.5 text-xs font-semibold text-[#172B3A]"
                      >
                        ✓ {item}
                      </div>
                    ))}
                  </div>
                </Card>

                <Card className="p-6">
                  <h2 className="text-lg font-bold text-[#172B3A]">
                    House Rules & Cancellation
                  </h2>
                  <ul className="mt-3 space-y-2 text-xs text-[#2C4558]">
                    {stay.houseRules.map((rule) => (
                      <li key={rule}>• {rule}</li>
                    ))}
                  </ul>
                  <p className="mt-4 rounded-[12px] bg-[#E5E9E8] px-3.5 py-2.5 text-xs font-semibold text-[#172B3A]">
                    {stay.cancellationPolicy}
                  </p>
                </Card>

                <FreeMapAdapter
                  markers={[
                    {
                      id: stay.summary.id,
                      title: stay.summary.title,
                      subtitle: stay.summary.locationLabel,
                      pricePaise: stay.summary.basePricePaise,
                      latitude: stay.summary.latitude,
                      longitude: stay.summary.longitude,
                    },
                  ]}
                  activeId={stay.summary.id}
                  onSelect={() => {}}
                />
              </div>

              {/* Sticky Right-Rail Booking Card */}
              <div className="lg:sticky lg:top-24 lg:self-start">
                <Card className="rounded-[24px] p-6 shadow-[0_8px_28px_rgba(23,43,58,0.12)]">
                  <div className="flex items-baseline justify-between">
                    <p className="text-2xl font-bold text-[#172B3A] tabular-nums">
                      {formatPaiseToInr(stay.summary.basePricePaise)}
                      <span className="text-sm font-normal text-[#5B6A74]">
                        {" "}
                        / night
                      </span>
                    </p>
                    <span className="text-xs font-semibold text-[#5B6A74]">
                      ★ {stay.summary.ratingAvg.toFixed(2)}
                    </span>
                  </div>

                  <div className="mt-5 grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-[#5B6A74]">
                        Check-in
                      </label>
                      <input
                        type="date"
                        value={checkInDate}
                        onChange={(e) => setCheckInDate(e.target.value)}
                        className="mt-1 w-full rounded-[12px] border border-[#D7DDD9] px-3 py-2 text-xs font-semibold text-[#172B3A]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase text-[#5B6A74]">
                        Check-out
                      </label>
                      <input
                        type="date"
                        value={checkOutDate}
                        onChange={(e) => setCheckOutDate(e.target.value)}
                        className="mt-1 w-full rounded-[12px] border border-[#D7DDD9] px-3 py-2 text-xs font-semibold text-[#172B3A]"
                      />
                    </div>
                  </div>

                  <div className="mt-3">
                    <label className="block text-[10px] font-bold uppercase text-[#5B6A74]">
                      Guests (max {stay.summary.maxGuests})
                    </label>
                    <select
                      value={guestsCount}
                      onChange={(e) => setGuestsCount(Number(e.target.value))}
                      className="mt-1 w-full rounded-[12px] border border-[#D7DDD9] bg-white px-3 py-2 text-xs font-semibold text-[#172B3A]"
                    >
                      {Array.from({ length: stay.summary.maxGuests }).map((_, idx) => (
                        <option key={idx + 1} value={idx + 1}>
                          {idx + 1} Guest{idx > 0 ? "s" : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  {breakdown && (
                    <div className="mt-5 space-y-2 border-t border-[#E5E9E8] pt-4 text-xs text-[#2C4558]">
                      <div className="flex justify-between">
                        <span>
                          {formatPaiseToInr(stay.summary.basePricePaise)} ×{" "}
                          {breakdown.nights} night(s)
                        </span>
                        <span className="tabular-nums">
                          {formatPaiseToInr(breakdown.baseAmountPaise)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Cleaning fee</span>
                        <span className="tabular-nums">
                          {formatPaiseToInr(breakdown.cleaningFeePaise)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Platform service fee</span>
                        <span className="tabular-nums">
                          {formatPaiseToInr(breakdown.serviceFeePaise)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>GST ({breakdown.gstRatePercent}%)</span>
                        <span className="tabular-nums">
                          {formatPaiseToInr(breakdown.gstPaise)}
                        </span>
                      </div>
                      <div className="flex justify-between border-t border-[#E5E9E8] pt-2.5 text-sm font-bold text-[#172B3A]">
                        <span>Total (INR)</span>
                        <span className="tabular-nums">
                          {formatPaiseToInr(breakdown.totalAmountPaise)}
                        </span>
                      </div>
                    </div>
                  )}

                  {error && (
                    <p className="mt-3 text-xs font-semibold text-[#B83A3A]">
                      {error}
                    </p>
                  )}

                  <Button
                    onClick={() => void handleReserve()}
                    disabled={reserving}
                    className="mt-5 w-full py-3"
                  >
                    {reserving ? "Holding dates..." : "Reserve Stay"}
                  </Button>
                  <p className="mt-2 text-center text-[11px] text-[#5B6A74]">
                    Booking is confirmed only after payment verification.
                  </p>
                </Card>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

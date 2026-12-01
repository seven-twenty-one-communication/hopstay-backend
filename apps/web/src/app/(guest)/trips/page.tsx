"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import { formatPaiseToInr } from "@/lib/location-api";
import { BookingDto, stayBookingApi } from "@/lib/booking-api";

export default function TripsPage() {
  const [trips, setTrips] = useState<BookingDto[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void stayBookingApi.listMyTrips().then((data) => {
      if (active) {
        setTrips(data);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  async function handleCancel(id: string) {
    await stayBookingApi.cancelBooking(id);
    const refreshed = await stayBookingApi.listMyTrips();
    setTrips(refreshed);
  }

  return (
    <div className="min-h-screen bg-[#F7F4EF]">
      <SiteHeader activePillar="stays" />

      <main className="mx-auto max-w-[960px] px-5 py-8 md:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#172B3A]">Your Trips</h1>
            <p className="text-xs text-[#5B6A74]">
              Scapia-inspired Digital Travel Passes for confirmed stays.
            </p>
          </div>
          <Link href="/search">
            <Button variant="outline" className="text-xs">
              Explore Stays
            </Button>
          </Link>
        </div>

        {loading ? (
          <Card className="p-8 text-sm text-[#5B6A74]">Loading your trips...</Card>
        ) : trips.length === 0 ? (
          <Card className="p-8 text-center">
            <p className="text-base font-bold text-[#172B3A]">No trips booked yet</p>
            <p className="mt-1 text-xs text-[#5B6A74]">
              Find heritage havelis, coastal villas, or Himalayan cabins across India.
            </p>
            <div className="mt-4">
              <Link href="/search">
                <Button>Start Exploring</Button>
              </Link>
            </div>
          </Card>
        ) : (
          <div className="space-y-5">
            {trips.map((trip) => (
              <Card
                key={trip.id}
                dark={trip.status === "CONFIRMED"}
                className="rounded-[24px] p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <Badge
                      tone={
                        trip.status === "CONFIRMED"
                          ? "success"
                          : trip.status === "CANCELLED"
                          ? "neutral"
                          : "warning"
                      }
                    >
                      {trip.status}
                    </Badge>
                    <h2
                      className={`mt-3 text-xl font-bold ${
                        trip.status === "CONFIRMED"
                          ? "text-white"
                          : "text-[#172B3A]"
                      }`}
                    >
                      {trip.propertyTitle}
                    </h2>
                    <p
                      className={`text-xs ${
                        trip.status === "CONFIRMED"
                          ? "text-[#E5E9E8]"
                          : "text-[#5B6A74]"
                      }`}
                    >
                      {trip.locationLabel} · Ref: {trip.bookingRef}
                    </p>
                  </div>

                  <div className="text-right">
                    <p
                      className={`text-lg font-bold tabular-nums ${
                        trip.status === "CONFIRMED"
                          ? "text-[#FDE7DF]"
                          : "text-[#172B3A]"
                      }`}
                    >
                      {formatPaiseToInr(trip.totalAmountPaise)}
                    </p>
                    <p
                      className={`text-xs ${
                        trip.status === "CONFIRMED"
                          ? "text-[#E5E9E8]"
                          : "text-[#5B6A74]"
                      }`}
                    >
                      {trip.checkInDate} → {trip.checkOutDate}
                    </p>
                  </div>
                </div>

                {trip.status === "CONFIRMED" && (
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-white/25 pt-4">
                    <span className="text-xs text-[#E5E9E8]">
                      {trip.nights} night(s) · {trip.guestsCount} guest(s)
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCancel(trip.id)}
                      className="rounded-full border border-white/30 px-4 py-1.5 text-xs font-semibold text-white hover:bg-white/10 cursor-pointer"
                    >
                      Cancel Booking
                    </button>
                  </div>
                )}

                {trip.status === "AWAITING_PAYMENT" && (
                  <div className="mt-4 flex justify-end">
                    <Link href={`/checkout/${trip.id}`}>
                      <Button className="text-xs">Complete Payment</Button>
                    </Link>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

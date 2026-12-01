"use client";

import React, { useEffect, useState } from "react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { FreeMapAdapter } from "@/components/location/FreeMapAdapter";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import { formatPaiseToInr } from "@/lib/location-api";
import { phase4Api, VehicleSummaryDto } from "@/lib/phase4-api";

const VEHICLE_FILTERS = [
  { id: "ALL", label: "All Rides" },
  { id: "SCOOTER", label: "Scooters" },
  { id: "BIKE", label: "Bikes" },
  { id: "CAR", label: "Self-Drive Cars" },
  { id: "LOCAL_TRANSPORT", label: "Local Transport" },
] as const;

export default function RidesPage() {
  const [selectedType, setSelectedType] = useState("ALL");
  const [rides, setRides] = useState<VehicleSummaryDto[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [selectedRide, setSelectedRide] = useState<VehicleSummaryDto | null>(null);
  const [pickupDate, setPickupDate] = useState("2026-12-20");
  const [daysCount, setDaysCount] = useState(2);
  const [enquirySent, setEnquirySent] = useState(false);

  useEffect(() => {
    let active = true;
    void phase4Api.listRides(selectedType).then((data) => {
      if (active) setRides(data);
    });
    return () => {
      active = false;
    };
  }, [selectedType]);

  async function handleEnquire(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedRide) return;
    await phase4Api.enquireRide(selectedRide.id, { pickupDate, daysCount });
    setEnquirySent(true);
  }

  return (
    <div className="min-h-screen bg-[#F7F4EF]">
      <SiteHeader activePillar="rides" />

      <main className="mx-auto max-w-[1360px] px-5 py-8 md:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge tone="success">0% Initial Vendor Commission · Commercial Yellow-Plate</Badge>
            <h1 className="mt-2 font-serif text-3xl font-bold text-[#172B3A]">
              Local Rides & Commercial Rentals
            </h1>
            <p className="text-sm text-[#5B6A74]">
              Verified scooties, motorcycles, self-drive cars, and local shuttles near your stay.
            </p>
          </div>
        </div>

        <div className="mb-6 flex flex-wrap gap-2">
          {VEHICLE_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSelectedType(f.id)}
              className={`rounded-full border px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                selectedType === f.id
                  ? "border-[#172B3A] bg-[#172B3A] text-white"
                  : "border-[#D7DDD9] bg-white text-[#2C4558]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="grid gap-4 sm:grid-cols-2">
            {rides.map((ride) => (
              <div key={ride.id} onMouseEnter={() => setActiveId(ride.id)}>
                <Card
                  className={`p-5 transition ${
                    activeId === ride.id ? "ring-2 ring-[#F36B45]" : ""
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Badge tone="success">Commercial Plate</Badge>
                    <span className="text-[11px] font-bold text-[#5B6A74]">
                      {ride.registrationPlate}
                    </span>
                  </div>

                  <h2 className="mt-3 text-base font-bold text-[#172B3A]">
                    {ride.title}
                  </h2>
                  <p className="mt-1 text-xs text-[#5B6A74]">
                    Pickup: {ride.pickupHubLabel}
                  </p>

                  <div className="mt-4 flex items-center justify-between border-t border-[#E5E9E8] pt-3">
                    <div>
                      <p className="text-base font-bold text-[#172B3A] tabular-nums">
                        {formatPaiseToInr(ride.dailyRatePaise)}
                        <span className="text-xs font-normal text-[#5B6A74]">
                          {" "}
                          / day
                        </span>
                      </p>
                      <p className="text-[11px] text-[#5B6A74]">
                        Refundable deposit:{" "}
                        {formatPaiseToInr(ride.securityDepositPaise)}
                      </p>
                    </div>
                    <Button
                      onClick={() => {
                        setSelectedRide(ride);
                        setEnquirySent(false);
                      }}
                      className="text-xs"
                    >
                      Enquire
                    </Button>
                  </div>
                </Card>
              </div>
            ))}
          </div>

          <div className="lg:sticky lg:top-24 lg:self-start">
            <FreeMapAdapter
              markers={rides.map((r) => ({
                id: r.id,
                title: r.title,
                subtitle: r.pickupHubLabel,
                pricePaise: r.dailyRatePaise,
                latitude: r.latitude,
                longitude: r.longitude,
              }))}
              activeId={activeId}
              onSelect={setActiveId}
            />
          </div>
        </div>

        {/* Enquiry Modal */}
        {selectedRide && (
          <div className="fixed inset-0 z-50 grid place-items-center bg-[#172B3A]/50 p-4">
            <Card className="w-full max-w-[440px] rounded-[24px] p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#172B3A]">
                  Send Rental Enquiry
                </h2>
                <button
                  type="button"
                  onClick={() => setSelectedRide(null)}
                  className="text-xs font-bold text-[#F36B45] cursor-pointer"
                >
                  Close
                </button>
              </div>
              <p className="mt-1 text-xs text-[#5B6A74]">
                {selectedRide.title} · {selectedRide.pickupHubLabel}
              </p>

              {enquirySent ? (
                <div className="mt-5 rounded-[16px] bg-[#2E7D5B]/10 p-4 text-xs font-semibold text-[#2E7D5B]">
                  Enquiry submitted! The commercial vendor will confirm availability for{" "}
                  {pickupDate} ({daysCount} days).
                </div>
              ) : (
                <form onSubmit={handleEnquire} className="mt-4 space-y-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-[#5B6A74]">
                      Pickup Date
                    </label>
                    <input
                      type="date"
                      value={pickupDate}
                      onChange={(e) => setPickupDate(e.target.value)}
                      className="mt-1 w-full rounded-[12px] border border-[#D7DDD9] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-[#5B6A74]">
                      Rental Days
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={daysCount}
                      onChange={(e) => setDaysCount(Number(e.target.value))}
                      className="mt-1 w-full rounded-[12px] border border-[#D7DDD9] px-3 py-2 text-sm"
                    />
                  </div>
                  <Button type="submit" className="w-full">
                    Submit Enquiry ({formatPaiseToInr(selectedRide.dailyRatePaise * daysCount)})
                  </Button>
                </form>
              )}
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}

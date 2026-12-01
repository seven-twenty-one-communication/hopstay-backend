"use client";

import React, { useState } from "react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import { getStoredSession } from "@/lib/api";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api/v1";

interface VendorFleetItem {
  id: string;
  title: string;
  vehicleType: string;
  registrationPlate: string;
  dailyInr: number;
  status: string;
}

export default function VendorDashboardPage() {
  const [vehicleType, setVehicleType] = useState("SCOOTER");
  const [title, setTitle] = useState("");
  const [registrationPlate, setRegistrationPlate] = useState("");
  const [pickupHubLabel, setPickupHubLabel] = useState("Baga Main Stand, Goa");
  const [dailyInr, setDailyInr] = useState(450);
  const [fleet, setFleet] = useState<VendorFleetItem[]>([
    {
      id: "veh-1",
      title: "Honda Activa 6G",
      vehicleType: "SCOOTER",
      registrationPlate: "GA-03-T-4821",
      dailyInr: 450,
      status: "APPROVED",
    },
  ]);
  const [msg, setMsg] = useState<string | null>(null);

  async function handleAddVehicle(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !registrationPlate.trim()) return;

    const session = getStoredSession();
    if (session?.accessToken) {
      try {
        await fetch(`${API_BASE}/vendor/vehicles`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.accessToken}`,
          },
          body: JSON.stringify({
            vehicleType,
            title,
            registrationPlate,
            pickupHubLabel,
            dailyRatePaise: dailyInr * 100,
            securityDepositPaise: 100000,
            latitude: 15.554,
            longitude: 73.755,
          }),
        });
      } catch {
        // Preview fallback
      }
    }

    setFleet((prev) => [
      {
        id: `veh-${Date.now()}`,
        title,
        vehicleType,
        registrationPlate: registrationPlate.toUpperCase(),
        dailyInr,
        status: "DRAFT (PENDING PERMIT CHECK)",
      },
      ...prev,
    ]);
    setTitle("");
    setRegistrationPlate("");
    setMsg("Commercial vehicle submitted (₹0 listing fee · 0% initial commission).");
  }

  return (
    <div className="min-h-screen bg-[#F7F4EF]">
      <SiteHeader activePillar="rides" />

      <main className="mx-auto max-w-[1100px] px-5 py-8 md:px-8">
        <div className="mb-6">
          <Badge tone="success">
            Local Vendor Portal · Free Initial Listing & 0% Initial Commission
          </Badge>
          <h1 className="mt-2 font-serif text-3xl font-bold text-[#172B3A]">
            Local Rental Vendor Console
          </h1>
          <p className="text-xs text-[#5B6A74]">
            Separate onboarding for scooters, bikes, cars & local transport. Free initial onboarding is an initial launch policy, not permanent.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
          <Card className="rounded-[24px] p-6">
            <h2 className="text-lg font-bold text-[#172B3A]">
              Add Commercial Vehicle (Free Listing)
            </h2>
            <form onSubmit={handleAddVehicle} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#5B6A74]">
                    Vehicle Type
                  </label>
                  <select
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value)}
                    className="mt-1 w-full rounded-[12px] border border-[#D7DDD9] bg-white px-3 py-2 text-sm"
                  >
                    <option value="SCOOTER">Scooter / Scooty</option>
                    <option value="BIKE">Motorcycle</option>
                    <option value="CAR">Self-Drive Car</option>
                    <option value="LOCAL_TRANSPORT">Local Transport</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#5B6A74]">
                    Daily Rate (₹)
                  </label>
                  <input
                    type="number"
                    min={200}
                    value={dailyInr}
                    onChange={(e) => setDailyInr(Number(e.target.value))}
                    className="mt-1 w-full rounded-[12px] border border-[#D7DDD9] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#5B6A74]">
                  Vehicle Model / Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Suzuki Access 125"
                  className="mt-1 w-full rounded-[12px] border border-[#D7DDD9] px-3.5 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#5B6A74]">
                    Commercial Plate No.
                  </label>
                  <input
                    type="text"
                    required
                    value={registrationPlate}
                    onChange={(e) => setRegistrationPlate(e.target.value)}
                    placeholder="GA-03-T-9102"
                    className="mt-1 w-full rounded-[12px] border border-[#D7DDD9] px-3 py-2 text-sm uppercase"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#5B6A74]">
                    Pickup Hub
                  </label>
                  <input
                    type="text"
                    value={pickupHubLabel}
                    onChange={(e) => setPickupHubLabel(e.target.value)}
                    className="mt-1 w-full rounded-[12px] border border-[#D7DDD9] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {msg && (
                <p className="text-xs font-semibold text-[#2E7D5B]">{msg}</p>
              )}

              <Button type="submit" className="w-full">
                Submit Vehicle (₹0 Listing Fee)
              </Button>
            </form>
          </Card>

          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#172B3A]">
              Fleet Inventory ({fleet.length})
            </h2>
            {fleet.map((v) => (
              <Card key={v.id} className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-[#172B3A]">{v.title}</h3>
                    <p className="text-xs text-[#5B6A74]">
                      {v.vehicleType} · Plate: {v.registrationPlate}
                    </p>
                  </div>
                  <Badge tone={v.status === "APPROVED" ? "success" : "warning"}>
                    {v.status}
                  </Badge>
                </div>
                <p className="mt-3 text-sm font-bold text-[#172B3A] tabular-nums">
                  ₹{v.dailyInr.toLocaleString("en-IN")} / day
                </p>
              </Card>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

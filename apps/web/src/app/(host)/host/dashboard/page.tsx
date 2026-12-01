"use client";

import React, { useState } from "react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import { getStoredSession } from "@/lib/api";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api/v1";

interface HostPropertyPreview {
  id: string;
  title: string;
  locationLabel: string;
  nightlyInr: number;
  status: string;
}

export default function HostDashboardPage() {
  const [title, setTitle] = useState("");
  const [propertyType, setPropertyType] = useState("VILLA");
  const [locationLabel, setLocationLabel] = useState("Baga, North Goa");
  const [nightlyInr, setNightlyInr] = useState(3500);
  const [maxGuests, setMaxGuests] = useState(4);
  const [description, setDescription] = useState("");
  const [listings, setListings] = useState<HostPropertyPreview[]>([
    {
      id: "seed-1",
      title: "Casa Mariposa Heritage Villa",
      locationLabel: "Baga, North Goa",
      nightlyInr: 4200,
      status: "APPROVED",
    },
  ]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const session = getStoredSession();
    if (session?.accessToken) {
      try {
        await fetch(`${API_BASE}/partner/properties`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.accessToken}`,
          },
          body: JSON.stringify({
            title,
            propertyType,
            categoryLabel: "Heritage Havelis",
            locationLabel,
            description: description || "Verified Indian stay listing.",
            basePricePaise: nightlyInr * 100,
            cleaningFeePaise: 40000,
            maxGuests,
            latitude: 15.5553,
            longitude: 73.7517,
          }),
        });
      } catch {
        // Preview mode fallback
      }
    }

    setListings((prev) => [
      {
        id: `prop-${Date.now()}`,
        title,
        locationLabel,
        nightlyInr,
        status: "UNDER_REVIEW",
      },
      ...prev,
    ]);
    setTitle("");
    setDescription("");
    setStatusMsg("Property submitted for admin moderation (UNDER_REVIEW).");
  }

  return (
    <div className="min-h-screen bg-[#F7F4EF]">
      <SiteHeader />

      <main className="mx-auto max-w-[1100px] px-5 py-8 md:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge tone="terracotta">Accommodation Partner Portal</Badge>
            <h1 className="mt-2 font-serif text-3xl font-bold text-[#172B3A]">
              Host Dashboard & Property Onboarding
            </h1>
            <p className="text-xs text-[#5B6A74]">
              Separate onboarding for Stays · Commission rate proposed at 8% (final rate TBD).
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
          <Card className="rounded-[24px] p-6">
            <h2 className="text-lg font-bold text-[#172B3A]">
              List a New Accommodation
            </h2>
            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <div>
                <label className="block text-[10px] font-bold uppercase text-[#5B6A74]">
                  Property Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Pichola Sunset Haveli"
                  className="mt-1 w-full rounded-[12px] border border-[#D7DDD9] px-3.5 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#5B6A74]">
                    Property Type
                  </label>
                  <select
                    value={propertyType}
                    onChange={(e) => setPropertyType(e.target.value)}
                    className="mt-1 w-full rounded-[12px] border border-[#D7DDD9] bg-white px-3 py-2 text-sm"
                  >
                    <option value="VILLA">Villa</option>
                    <option value="HOMESTAY">Homestay</option>
                    <option value="HAVELI">Haveli</option>
                    <option value="HOTEL">Hotel</option>
                    <option value="RESORT">Resort</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#5B6A74]">
                    Nightly Rate (₹)
                  </label>
                  <input
                    type="number"
                    min={500}
                    value={nightlyInr}
                    onChange={(e) => setNightlyInr(Number(e.target.value))}
                    className="mt-1 w-full rounded-[12px] border border-[#D7DDD9] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#5B6A74]">
                    City / Area
                  </label>
                  <input
                    type="text"
                    value={locationLabel}
                    onChange={(e) => setLocationLabel(e.target.value)}
                    className="mt-1 w-full rounded-[12px] border border-[#D7DDD9] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-[#5B6A74]">
                    Max Guests
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={maxGuests}
                    onChange={(e) => setMaxGuests(Number(e.target.value))}
                    className="mt-1 w-full rounded-[12px] border border-[#D7DDD9] px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase text-[#5B6A74]">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe rooms, surroundings, and house rules..."
                  className="mt-1 w-full rounded-[12px] border border-[#D7DDD9] px-3.5 py-2 text-sm"
                />
              </div>

              {statusMsg && (
                <p className="text-xs font-semibold text-[#2E7D5B]">{statusMsg}</p>
              )}

              <Button type="submit" className="w-full">
                Submit Property for Review
              </Button>
            </form>
          </Card>

          <div className="space-y-4">
            <h2 className="text-lg font-bold text-[#172B3A]">
              Your Properties ({listings.length})
            </h2>
            {listings.map((item) => (
              <Card key={item.id} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#172B3A]">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#5B6A74]">{item.locationLabel}</p>
                  </div>
                  <Badge
                    tone={item.status === "APPROVED" ? "success" : "warning"}
                  >
                    {item.status}
                  </Badge>
                </div>
                <p className="mt-3 text-sm font-bold text-[#172B3A] tabular-nums">
                  ₹{item.nightlyInr.toLocaleString("en-IN")} / night
                </p>
              </Card>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { Button, Badge } from "@/components/ui/Primitives";
import { PropertyCard, DestinationCard } from "@/components/ui/Cards";

// Mock data - replace with real API calls
const DESTINATIONS = [
  {
    slug: "goa",
    name: "Goa",
    tagline: "Beaches · Cafés · Villas",
    imageUrl:
      "https://images.unsplash.com/photo-1555346586-26b2885b20ed?w=600&h=450&fit=crop",
    startingPricePaise: 420000,
    season: "Oct - Mar",
  },
  {
    slug: "manali",
    name: "Manali",
    tagline: "Peaks · Trails · Chalets",
    imageUrl:
      "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=600&h=450&fit=crop",
    startingPricePaise: 350000,
    season: "Mar - Jun",
  },
  {
    slug: "jaipur",
    name: "Jaipur",
    tagline: "Forts · Bazaars · Havelis",
    imageUrl:
      "https://images.unsplash.com/photo-1569163139394-de4798aa62b3?w=600&h=450&fit=crop",
    startingPricePaise: 280000,
    season: "Oct - Mar",
  },
  {
    slug: "udaipur",
    name: "Udaipur",
    tagline: "Lakes · Palaces · Rooftops",
    imageUrl:
      "https://images.unsplash.com/photo-1531512073830-ba890ca3e521?w=600&h=450&fit=crop",
    startingPricePaise: 320000,
    season: "Oct - Apr",
  },
  {
    slug: "coorg",
    name: "Coorg",
    tagline: "Estates · Falls · Cabins",
    imageUrl:
      "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&h=450&fit=crop",
    startingPricePaise: 380000,
    season: "Jun - Oct",
  },
];

const CURATED_STAYS = [
  {
    id: "stay-1",
    slug: "laterite-garden-villa",
    title: "Laterite Garden Villa",
    locationLabel: "Assagao, North Goa",
    imageUrl:
      "https://images.unsplash.com/photo-1571896349842-278cccb24ae0?w=600&h=450&fit=crop",
    pricePerNightPaise: 420000,
    rating: 4.94,
    reviews: 127,
    trustBadge: "Verified",
    city: "goa",
  },
  {
    id: "stay-2",
    slug: "mistwood-estate-cabin",
    title: "Mistwood Estate Cabin",
    locationLabel: "Madikeri, Coorg",
    imageUrl:
      "https://images.unsplash.com/photo-1543086703-96b9d3341fce?w=600&h=450&fit=crop",
    pricePerNightPaise: 560000,
    rating: 4.88,
    reviews: 94,
    trustBadge: "Verified",
    city: "coorg",
  },
  {
    id: "stay-3",
    slug: "himalayan-ridge-retreat",
    title: "Himalayan Ridge Retreat",
    locationLabel: "Shimla, Himachal Pradesh",
    imageUrl:
      "https://images.unsplash.com/photo-1587137265281-33a94f49cb84?w=600&h=450&fit=crop",
    pricePerNightPaise: 490000,
    rating: 4.92,
    reviews: 156,
    trustBadge: "Verified",
    city: "manali",
  },
  {
    id: "stay-4",
    slug: "lakeside-palace-heritage",
    title: "Lakeside Palace Heritage",
    locationLabel: "City Palace, Udaipur",
    imageUrl:
      "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=600&h=450&fit=crop",
    pricePerNightPaise: 650000,
    rating: 4.96,
    reviews: 203,
    trustBadge: "Verified",
    city: "udaipur",
  },
];

type Pillar = "stays" | "scooties" | "cars";

export default function HomeDiscovery() {
  const [pillar, setPillar] = useState<Pillar>("stays");
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [wishlisted, setWishlisted] = useState<Set<string>>(new Set());

  const filteredStays = useMemo(() => {
    if (!selectedCity) return CURATED_STAYS;
    return CURATED_STAYS.filter((stay) => stay.city === selectedCity);
  }, [selectedCity]);

  const toggleWishlist = (id: string) => {
    const newSet = new Set(wishlisted);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setWishlisted(newSet);
  };

  return (
    <div className="min-h-screen bg-light-surface">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-6 md:px-8 py-4 flex items-center justify-between gap-6">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-primary text-light-on-primary">
              <span className="material-symbols-outlined text-[20px]">
                explore
              </span>
            </div>
            <span className="font-headline text-headline-sm text-light-on-surface">
              Hopstay
            </span>
          </Link>

          {/* Mode Tabs */}
          <div
            role="tablist"
            aria-label="Hopstay booking modes"
            className="inline-flex items-center gap-2 rounded-full bg-light-surface-container-low p-1 border border-light-outline-variant"
          >
            {(["stays", "scooties", "cars"] as const).map((mode) => (
              <button
                key={mode}
                role="tab"
                aria-selected={pillar === mode}
                onClick={() => setPillar(mode)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 font-label text-label-lg transition-colors duration-state-change ${
                  pillar === mode
                    ? "bg-light-primary text-light-on-primary"
                    : "text-light-on-surface-variant hover:text-light-on-surface"
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">
                  {mode === "stays"
                    ? "villa"
                    : mode === "scooties"
                      ? "two_wheeler"
                      : "directions_car"}
                </span>
                <span className="capitalize">{mode}</span>
              </button>
            ))}
          </div>

          {/* Global Actions */}
          <nav className="flex items-center gap-4 shrink-0">
            <Link
              href="/search"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface"
            >
              Explore
            </Link>
            <Link
              href="/trips"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface"
            >
              Trips
            </Link>
            <Link
              href="/askme"
              className="inline-flex items-center justify-center gap-2 h-10 rounded-full bg-light-tertiary px-4 text-light-on-tertiary font-label text-label-lg transition-colors duration-state-change hover:bg-light-tertiary-container"
            >
              <span className="material-symbols-outlined text-[18px]">
                auto_awesome
              </span>
              <span>Ask Me</span>
            </Link>
            <Link
              href="/account"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low"
              aria-label="Account and profile"
            >
              <span className="material-symbols-outlined text-[20px]">
                person
              </span>
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 md:px-8 py-8">
        {/* Hero Section */}
        <section className="mb-12">
          <div className="grid grid-cols-1 lg:grid-cols-7 gap-6 items-stretch">
            {/* Search Section */}
            <div className="lg:col-span-5 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col justify-between gap-5">
              <div>
                <h1 className="font-headline text-headline-lg text-light-on-surface mb-2">
                  Stays with scooties & cars nearby
                </h1>
                <p className="font-body text-body-lg text-light-on-surface-variant">
                  Book curated weekend stays and pick up a helmet-ready scooty or SUV steps
                  away whenever you want.
                </p>
              </div>

              {/* Search Form */}
              <form
                role="search"
                className="flex flex-col gap-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  // TODO: Navigate to search
                }}
              >
                <div className="flex flex-wrap md:flex-nowrap items-center w-full rounded-full bg-light-surface-container-low border border-light-outline-variant p-2 pl-5 gap-3 focus-within:border-light-primary">
                  <span className="material-symbols-outlined text-[20px] text-light-on-surface-variant shrink-0">
                    location_on
                  </span>
                  <input
                    type="search"
                    aria-label="Search destination"
                    placeholder="Search Goa, Manali, Jaipur, Udaipur, Coorg..."
                    className="w-full bg-transparent border-none p-0 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:ring-0"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 rounded-full bg-light-primary px-5 py-2.5 text-light-on-primary font-label text-label-lg shrink-0 transition-colors duration-state-change hover:bg-light-primary-container"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      search
                    </span>
                    <span>Search</span>
                  </button>
                </div>

                {/* Date & Guest Selectors */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex items-center gap-2 rounded-full bg-light-surface-container-low border border-light-outline-variant px-3.5 py-1.5">
                    <span className="material-symbols-outlined text-[16px] text-light-primary">
                      calendar_today
                    </span>
                    <span className="font-label text-label-md text-light-on-surface-variant">
                      Check-in
                    </span>
                    <span className="font-label text-label-md text-light-on-surface">
                      12 Dec
                    </span>
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-full bg-light-surface-container-low border border-light-outline-variant px-3.5 py-1.5">
                    <span className="material-symbols-outlined text-[16px] text-light-primary">
                      event
                    </span>
                    <span className="font-label text-label-md text-light-on-surface-variant">
                      Check-out
                    </span>
                    <span className="font-label text-label-md text-light-on-surface">
                      14 Dec
                    </span>
                  </div>
                  <button
                    type="button"
                    className="inline-flex items-center gap-2 rounded-full bg-light-surface-container-low border border-light-outline-variant px-3.5 py-1.5 hover:border-light-primary transition-colors duration-state-change"
                  >
                    <span className="material-symbols-outlined text-[16px] text-light-secondary">
                      group
                    </span>
                    <span className="font-label text-label-md text-light-on-surface">
                      2 guests
                    </span>
                  </button>
                </div>
              </form>
            </div>

            {/* Ask Me Card */}
            <div className="lg:col-span-2 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[22px] text-light-tertiary">
                    auto_awesome
                  </span>
                  <h2 className="font-headline text-headline-sm text-light-on-surface">
                    Ask Hopstay AI
                  </h2>
                </div>
              </div>

              <div className="space-y-3">
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Describe your ideal trip, and we&apos;ll recommend verified stays and nearby
                  rentals.
                </p>
                <Link
                  href="/askme"
                  className="inline-flex items-center justify-center rounded-full bg-light-tertiary px-4 py-2 font-label text-label-md text-light-on-tertiary hover:bg-light-tertiary-container transition-colors"
                >
                  Open chat →
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Destination Cards */}
        <section className="mb-12">
          <div className="mb-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Explore Destinations
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Click a city to filter stays, spots, and food — or open the full guide
                </p>
              </div>
              <Link
                href="/search"
                className="font-label text-label-lg text-light-primary hover:underline shrink-0"
              >
                View all guides →
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {DESTINATIONS.map((dest) => (
              <button
                key={dest.slug}
                onClick={() => setSelectedCity(selectedCity === dest.slug ? null : dest.slug)}
                className={`text-left rounded-lg border p-0 overflow-hidden transition-colors duration-state-change ${
                  selectedCity === dest.slug
                    ? "border-light-primary"
                    : "border-light-outline-variant hover:border-light-primary"
                }`}
              >
                <DestinationCard
                  slug={dest.slug}
                  name={dest.name}
                  tagline={dest.tagline}
                  imageUrl={dest.imageUrl}
                  startingPricePaise={dest.startingPricePaise}
                  season={dest.season}
                />
              </button>
            ))}
          </div>
        </section>

        {/* Curated Stays */}
        <section>
          <div className="mb-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Curated weekend stays
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Showing {filteredStays.length} verified stays
                  {selectedCity && ` in ${selectedCity}`}
                </p>
              </div>
              {selectedCity && (
                <button
                  onClick={() => setSelectedCity(null)}
                  className="font-label text-label-lg text-light-primary hover:underline"
                >
                  Clear filter →
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredStays.map((stay) => (
              <PropertyCard
                key={stay.id}
                id={stay.id}
                slug={stay.slug}
                title={stay.title}
                locationLabel={stay.locationLabel}
                imageUrl={stay.imageUrl}
                pricePerNightPaise={stay.pricePerNightPaise}
                rating={stay.rating}
                reviews={stay.reviews}
                trustBadge={stay.trustBadge}
                isWishlisted={wishlisted.has(stay.id)}
                onWishlistToggle={toggleWishlist}
              />
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

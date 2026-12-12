"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { Button, Badge } from "@/components/ui/Primitives";
import {
  AttractionCard,
  DiningCard,
  ItineraryCard,
  StayRidePromoCard,
} from "@/components/ui/DestinationCards";

// Mock data for Goa destination
const GOA_DESTINATION = {
  slug: "goa",
  name: "Goa",
  season: "Oct - Mar",
  temperature: "24°C–31°C",
  transport: "Scooty (₹499/day) & SUVs",
  heroImageUrl:
    "https://images.unsplash.com/photo-1555346586-26b2885b20ed?w=1200&h=675&fit=crop",
  heroAlt: "Golden hour cliffside view of Chapora Fort and Vagator beach in Goa",
  description: "Beaches, Portuguese heritage, vibrant nightlife, and water sports",
};

const ATTRACTIONS = [
  {
    id: "1",
    title: "Dudhsagar Falls",
    description:
      "Four-tiered jungle cascade inside Bhagwan Mahaveer Sanctuary. Best visited early morning.",
    imageUrl:
      "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=600&h=450&fit=crop",
    tags: ["Waterfall", "Family"],
    mapsUrl: "https://maps.google.com/place/Dudhsagar+Falls",
  },
  {
    id: "2",
    title: "Kakolem (Tiger) Beach",
    description:
      "Quiet cliffside cove in South Goa reached via a short forest trail—zero beach shacks, crystal water.",
    imageUrl:
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&h=450&fit=crop",
    tags: ["Hidden gem", "Couples"],
    mapsUrl: "https://maps.google.com/place/Kakolem+Beach",
  },
  {
    id: "3",
    title: "Anjuna & Chapora Trail",
    description:
      "Wednesday flea market for artisan crafts, sunset fort viewpoint, and acoustic live music along Ozran cliffs.",
    imageUrl:
      "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=600&h=450&fit=crop",
    tags: ["Markets", "Nightlife", "Adventure"],
    mapsUrl: "https://maps.google.com/place/Anjuna+Beach",
  },
];

const DINING_CATEGORIES = [
  "Best breakfast",
  "Popular brunch",
  "Lunch",
  "Dinner",
  "Local cuisine",
  "Street food",
  "Family",
  "Romantic",
  "Budget",
  "Premium",
];

const DINING_PLACES = {
  "Best breakfast": [
    {
      id: "d1",
      title: "Artjuna Garden Café",
      description: "Shaded Portuguese courtyard with fresh sourdough, shakshuka, and cold brew.",
      tags: ["Breakfast & Brunch", "Café"],
      imageUrl:
        "https://images.unsplash.com/photo-1495521821757-a1efb6729352?w=600&h=450&fit=crop",
      location: "Anjuna",
      verifiedHours: "8:00 AM–10:00 PM",
      priceForTwo: "₹900 for two",
      mapsUrl: "https://maps.google.com/place/Artjuna+Garden+Cafe",
      reviewsUrl: "https://maps.google.com/place/Artjuna+Garden+Cafe/reviews",
    },
    {
      id: "d2",
      title: "The Lazy Olive",
      description: "Beachfront Mediterranean café with fresh-pressed juices, granola bowls, and coffee roasts.",
      tags: ["Breakfast", "Café", "Brunch"],
      imageUrl:
        "https://images.unsplash.com/photo-1521017387116-fbbfc66d7a94?w=600&h=450&fit=crop",
      location: "Morjim",
      verifiedHours: "7:30 AM–11:00 AM",
      priceForTwo: "₹600 for two",
      mapsUrl: "https://maps.google.com/place/The+Lazy+Olive",
      reviewsUrl: "https://maps.google.com/place/The+Lazy+Olive/reviews",
    },
  ],
  "Popular brunch": [
    {
      id: "d3",
      title: "Vinayak Family Restaurant",
      description:
        "Classic Assagao spot for Goan fish thali, prawn rava fry, and local sol kadhi.",
      tags: ["Local cuisine", "Speciality dishes"],
      imageUrl:
        "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&h=450&fit=crop",
      location: "Assagao",
      verifiedHours: "11:00 AM–10:00 PM",
      priceForTwo: "₹700 for two",
      mapsUrl: "https://maps.google.com/place/Vinayak+Family+Restaurant",
      reviewsUrl:
        "https://maps.google.com/place/Vinayak+Family+Restaurant/reviews",
    },
  ],
  "Lunch": [
    {
      id: "d4",
      title: "Thalassa Restaurant",
      description: "Cliffside Greek restaurant with fresh seafood, feta salads, and sunset views.",
      tags: ["Dinner", "Seafood", "Premium"],
      imageUrl:
        "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&h=450&fit=crop",
      location: "Vagator",
      verifiedHours: "12:00 PM–11:00 PM",
      priceForTwo: "₹1200 for two",
      mapsUrl: "https://maps.google.com/place/Thalassa",
      reviewsUrl: "https://maps.google.com/place/Thalassa/reviews",
    },
  ],
  "Dinner": [],
  "Local cuisine": [],
  "Street food": [],
  "Family": [],
  "Romantic": [],
  "Budget": [],
  "Premium": [],
};

export default function DestinationExplore({ slug = "goa" }: { slug?: string }) {
  const [selectedDiningCategory, setSelectedDiningCategory] = useState("Best breakfast");

  const diningItems = useMemo(() => {
    return DINING_PLACES[selectedDiningCategory as keyof typeof DINING_PLACES] || [];
  }, [selectedDiningCategory]);

  return (
    <div className="min-h-screen bg-light-surface">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-light-surface border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-6 md:px-8 py-4 flex items-center justify-between gap-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-light-primary text-light-on-primary">
              <span className="material-symbols-outlined text-[20px]">
                explore
              </span>
            </div>
            <span className="font-headline text-headline-sm text-light-on-surface">
              Hopstay
            </span>
          </Link>
          <nav className="flex items-center gap-4">
            <Link
              href="/"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface"
            >
              Home
            </Link>
            <Link
              href="/search"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface"
            >
              Search
            </Link>
          </nav>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 md:px-8 py-8">
        {/* Hero Section */}
        <section className="mb-12 grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
          {/* Destination Info */}
          <div className="lg:col-span-2 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-6 h-fit">
            <div className="mb-4">
              <h1 className="font-headline text-headline-lg text-light-on-surface">
                {GOA_DESTINATION.name}
              </h1>
              <p className="font-body text-body-lg text-light-on-surface-variant mt-1">
                {GOA_DESTINATION.description}
              </p>
            </div>

            <div className="flex items-center gap-3 mb-5">
              <Button variant="primary" className="flex-1">
                <span className="material-symbols-outlined">add</span>
                <span>Add to trip</span>
              </Button>
              <button
                type="button"
                aria-label="Share destination guide"
                className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-[18px]">
                  share
                </span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-3">
                <span className="block font-label text-label-md text-light-on-surface-variant">
                  Best time to visit
                </span>
                <span className="font-body text-body-md text-light-on-surface">
                  {GOA_DESTINATION.season} ({GOA_DESTINATION.temperature})
                </span>
              </div>
              <div className="rounded bg-light-surface-container-low border border-light-outline-variant p-3">
                <span className="block font-label text-label-md text-light-on-surface-variant">
                  Getting around
                </span>
                <span className="font-body text-body-md text-light-on-surface">
                  {GOA_DESTINATION.transport}
                </span>
              </div>
            </div>
          </div>

          {/* Hero Image */}
          <div className="lg:col-span-3 aspect-[16/9] w-full rounded-lg overflow-hidden bg-light-surface-container border border-light-outline-variant">
            <Image
              src={GOA_DESTINATION.heroImageUrl}
              alt={GOA_DESTINATION.heroAlt}
              width={1200}
              height={675}
              className="w-full h-full object-cover"
              priority
            />
          </div>
        </section>

        {/* Attractions Section */}
        <section id="attractions" className="mb-12 flex flex-col gap-5">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Must-visit places & hidden gems
            </h2>
            <span className="font-body text-body-md text-light-on-surface-variant">
              Beaches · Forts · Waterfalls · Family · Couples · Adventure · Markets
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {ATTRACTIONS.map((attraction) => (
              <AttractionCard
                key={attraction.id}
                title={attraction.title}
                description={attraction.description}
                imageUrl={attraction.imageUrl}
                tags={attraction.tags}
                mapsUrl={attraction.mapsUrl}
              />
            ))}
          </div>
        </section>

        {/* Dining Section */}
        <section id="dining" className="mb-12 flex flex-col gap-5">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Dining discovery & local food
            </h2>
            <span className="font-body text-body-md text-light-on-surface-variant">
              Editorial picks · Verified hours shown only when checked
            </span>
          </div>

          {/* Dining Category Tabs */}
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Dining categories">
            {DINING_CATEGORIES.map((category) => (
              <button
                key={category}
                role="tab"
                aria-selected={selectedDiningCategory === category}
                onClick={() => setSelectedDiningCategory(category)}
                className={`rounded-full px-3.5 py-1.5 font-label text-label-md transition-colors duration-state-change ${
                  selectedDiningCategory === category
                    ? "bg-light-primary text-light-on-primary"
                    : "bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant hover:text-light-on-surface"
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {/* Dining Grid */}
          {diningItems.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {diningItems.map((place) => (
                <DiningCard
                  key={place.id}
                  title={place.title}
                  description={place.description}
                  tags={place.tags}
                  imageUrl={place.imageUrl}
                  location={place.location}
                  verifiedHours={place.verifiedHours}
                  priceForTwo={place.priceForTwo}
                  mapsUrl={place.mapsUrl}
                  reviewsUrl={place.reviewsUrl}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <p className="font-body text-body-md text-light-on-surface-variant">
                No dining recommendations available for this category yet.
              </p>
            </div>
          )}
        </section>

        {/* Itineraries & Stay/Ride Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6">
            <ItineraryCard
              title="Suggested 3-day Goa itinerary"
              description="Day 1: Assagao brunch → Chapora Fort sunset. Day 2: Scooty ride to Divar Island & Fontainhas. Day 3: Dudhsagar morning trip & Palolem kayak."
              note="Travel tip: Carry a digital driving license (DigiLocker) for scooty pickups and UPI for local markets."
            />
          </div>
          <div className="lg:col-span-6">
            <StayRidePromoCard
              title="Stay & ride in Goa"
              description="Book Laterite Garden Villa (₹4,200/night) or reserve a standalone Honda Activa 6G (₹499/day) 250m away."
              stayButtonText="Explore Goa stays"
              rideButtonText="Rent scooty or car"
              onStayClick="/search?destination=goa"
              onRideClick="/rides?destination=goa"
            />
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="mt-12 border-t border-light-outline-variant bg-light-surface-container-low">
        <div className="max-w-7xl mx-auto px-6 md:px-8 py-6 flex flex-wrap items-center justify-between gap-4">
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Hopstay Explore · Original editorial guides, nearby stays, and local scooty/car rentals
          </p>
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface"
            >
              Home
            </Link>
            <Link
              href="/login"
              className="font-body text-body-sm text-light-on-surface-variant hover:text-light-on-surface"
            >
              Sign in
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

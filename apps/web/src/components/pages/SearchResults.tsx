"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { PropertyCard } from "@/components/ui/Cards";
import { EmptyState } from "@/components/ui/EmptyState";
import { SiteHeader } from "@/components/layout/SiteHeader";

const MOCK_SEARCH_RESULTS = [
  {
    id: "search-stay-1",
    slug: "laterite-garden-villa",
    title: "Laterite Garden Villa",
    locationLabel: "Assagao, North Goa",
    imageUrl:
      "https://images.unsplash.com/photo-1571896349842-278cccb24ae0?w=600&h=450&fit=crop",
    pricePerNightPaise: 420000,
    rating: 4.94,
    reviews: 127,
  },
  {
    id: "search-stay-2",
    slug: "mistwood-estate-cabin",
    title: "Mistwood Estate Cabin",
    locationLabel: "Madikeri, Coorg",
    imageUrl:
      "https://images.unsplash.com/photo-1543086703-96b9d3341fce?w=600&h=450&fit=crop",
    pricePerNightPaise: 560000,
    rating: 4.88,
    reviews: 94,
  },
  {
    id: "search-stay-3",
    slug: "himalayan-ridge-retreat",
    title: "Himalayan Ridge Retreat",
    locationLabel: "Shimla, Himachal Pradesh",
    imageUrl:
      "https://images.unsplash.com/photo-1587137265281-33a94f49cb84?w=600&h=450&fit=crop",
    pricePerNightPaise: 490000,
    rating: 4.92,
    reviews: 156,
  },
  {
    id: "search-stay-4",
    slug: "lakeside-palace-heritage",
    title: "Lakeside Palace Heritage",
    locationLabel: "Udaipur, Rajasthan",
    imageUrl:
      "https://images.unsplash.com/photo-1517457373614-b7152f800fd1?w=600&h=450&fit=crop",
    pricePerNightPaise: 750000,
    rating: 4.9,
    reviews: 203,
  },
  {
    id: "search-stay-5",
    slug: "pine-forest-eco-lodge",
    title: "Pine Forest Eco Lodge",
    locationLabel: "Manali, Himachal Pradesh",
    imageUrl:
      "https://images.unsplash.com/photo-1584132604936-0d26d3f8a26b?w=600&h=450&fit=crop",
    pricePerNightPaise: 350000,
    rating: 4.85,
    reviews: 68,
  },
  {
    id: "search-stay-6",
    slug: "monsoon-riverside-resort",
    title: "Monsoon Riverside Resort",
    locationLabel: "Wayanad, Kerala",
    imageUrl:
      "https://images.unsplash.com/photo-1605121900529-a4b3d7e51b15?w=600&h=450&fit=crop",
    pricePerNightPaise: 480000,
    rating: 4.87,
    reviews: 112,
  },
  {
    id: "search-stay-7",
    slug: "desert-palace-jaisalmer",
    title: "Desert Palace Jaisalmer",
    locationLabel: "Jaisalmer, Rajasthan",
    imageUrl:
      "https://images.unsplash.com/photo-1570129477492-45a003537e1f?w=600&h=450&fit=crop",
    pricePerNightPaise: 320000,
    rating: 4.8,
    reviews: 95,
  },
  {
    id: "search-stay-8",
    slug: "backwater-houseboat",
    title: "Backwater Houseboat",
    locationLabel: "Alleppey, Kerala",
    imageUrl:
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&h=450&fit=crop",
    pricePerNightPaise: 580000,
    rating: 4.93,
    reviews: 184,
  },
];

type SortOption = "relevance" | "price-low" | "price-high" | "rating";

export default function SearchResults({
  destination = "Goa",
  checkInDate = "12 Dec",
  checkOutDate = "14 Dec",
  guests = 2,
}: {
  destination?: string;
  checkInDate?: string;
  checkOutDate?: string;
  guests?: number;
}) {
  const [wishlisted, setWishlisted] = useState<Set<string>>(new Set());
  const [sortBy, setSortBy] = useState<SortOption>("relevance");
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 1000000]);
  const [showFilters, setShowFilters] = useState(false);

  const toggleWishlist = (id: string) => {
    const newSet = new Set(wishlisted);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setWishlisted(newSet);
  };

  const filteredAndSortedResults = useMemo(() => {
    const results = MOCK_SEARCH_RESULTS.filter(
      (stay) =>
        stay.pricePerNightPaise >= priceRange[0] &&
        stay.pricePerNightPaise <= priceRange[1]
    );

    if (sortBy === "price-low") {
      results.sort((a, b) => a.pricePerNightPaise - b.pricePerNightPaise);
    } else if (sortBy === "price-high") {
      results.sort((a, b) => b.pricePerNightPaise - a.pricePerNightPaise);
    } else if (sortBy === "rating") {
      results.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    }

    return results;
  }, [sortBy, priceRange]);

  if (filteredAndSortedResults.length === 0) {
    return (
      <div className="min-h-screen bg-light-surface">
        <SiteHeader activePillar="stays" />
        <main className="max-w-7xl mx-auto px-6 md:px-8 py-8">
          <EmptyState variant="results" />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-light-surface">
      <SiteHeader activePillar="stays" />

      <main className="max-w-7xl mx-auto px-6 md:px-8 py-8">
        {/* Search Criteria Summary */}
        <section className="mb-8">
          <div className="flex flex-wrap items-center gap-3 mb-6">
            <div className="rounded-full bg-light-surface-container-low border border-light-outline-variant px-4 py-2">
              <span className="font-label text-label-md text-light-on-surface">
                📍 {destination}
              </span>
            </div>
            <div className="rounded-full bg-light-surface-container-low border border-light-outline-variant px-4 py-2">
              <span className="font-label text-label-md text-light-on-surface">
                📅 {checkInDate} - {checkOutDate}
              </span>
            </div>
            <div className="rounded-full bg-light-surface-container-low border border-light-outline-variant px-4 py-2">
              <span className="font-label text-label-md text-light-on-surface">
                👥 {guests} guests
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              {filteredAndSortedResults.length} Stays Found
            </h1>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="inline-flex items-center gap-2 rounded-full bg-light-surface-container-low border border-light-outline-variant px-4 py-2 text-light-on-surface font-label text-label-md hover:border-light-primary transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">
                  tune
                </span>
                <span>Filters</span>
              </button>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="rounded-full bg-light-surface-container-low border border-light-outline-variant px-4 py-2 text-light-on-surface font-label text-label-md hover:border-light-primary focus:outline-none focus:border-light-primary appearance-none cursor-pointer"
              >
                <option value="relevance">Sort: Relevance</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="rating">Top Rated</option>
              </select>
            </div>
          </div>
        </section>

        {/* Filters Panel */}
        {showFilters && (
          <section className="mb-8 p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant">
            <h2 className="font-headline text-headline-sm text-light-on-surface mb-4">
              Filters
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-label text-label-lg text-light-on-surface mb-3">
                  Price Range
                </h3>
                <div className="space-y-2">
                  <input
                    type="range"
                    min="0"
                    max="1000000"
                    value={priceRange[1]}
                    onChange={(e) =>
                      setPriceRange([priceRange[0], parseInt(e.target.value)])
                    }
                    className="w-full"
                  />
                  <div className="flex justify-between font-body text-body-sm text-light-on-surface-variant">
                    <span>₹{Math.floor(priceRange[0] / 100)}</span>
                    <span>₹{Math.floor(priceRange[1] / 100)}</span>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-label text-label-lg text-light-on-surface mb-3">
                  Rating
                </h3>
                <div className="space-y-2">
                  {[5, 4, 3].map((rating) => (
                    <label
                      key={rating}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <input type="checkbox" className="w-4 h-4 cursor-pointer" />
                      <span className="font-body text-body-sm text-light-on-surface">
                        {rating}★+
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Results Grid */}
        <section>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredAndSortedResults.map((stay) => (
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
                isWishlisted={wishlisted.has(stay.id)}
                onWishlistToggle={() => toggleWishlist(stay.id)}
              />
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

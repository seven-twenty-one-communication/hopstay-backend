"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AutocompleteItem, locationApi } from "@/lib/location-api";
import { IconArrowRight } from "@/components/ui/Icons";

export function SearchPill({
  initialQuery = "",
  pillar = "stays",
}: {
  initialQuery?: string;
  pillar?: "stays" | "rides" | "explore";
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [checkIn, setCheckIn] = useState("");
  const [guests, setGuests] = useState(2);
  const [suggestions, setSuggestions] = useState<AutocompleteItem[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!query.trim()) {
      return;
    }
    const timer = setTimeout(() => {
      void locationApi.autocomplete(query).then((items) => {
        setSuggestions(items);
      });
    }, 160);
    return () => clearTimeout(timer);
  }, [query]);

  function handleSelect(item: AutocompleteItem) {
    setQuery(item.name);
    setOpen(false);
    if (pillar === "explore" && item.kind === "DESTINATION") {
      router.push(`/destinations/${item.slug}`);
      return;
    }
    router.push(
      `/search?q=${encodeURIComponent(item.name)}&slug=${encodeURIComponent(
        item.slug
      )}&guests=${guests}`
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setOpen(false);
    router.push(
      `/search?q=${encodeURIComponent(query)}&guests=${guests}&pillar=${pillar}`
    );
  }

  return (
    <div className="relative mx-auto max-w-[820px]">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col items-stretch justify-between gap-2 rounded-[26px] border border-[#DDDCD3] bg-white p-2 shadow-[0_8px_28px_rgba(25,56,47,0.08)] md:flex-row md:items-center md:rounded-full"
      >
        {/* Where */}
        <div className="flex-1 px-4 py-1.5">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#172B3A]">
            Where in India
          </label>
          <input
            type="text"
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              const next = e.target.value;
              setQuery(next);
              if (!next.trim()) setSuggestions([]);
              setOpen(true);
            }}
            placeholder="Search Goa, Udaipur, Jaipur, Manali..."
            className="w-full bg-transparent text-sm font-medium text-[#172B3A] outline-none placeholder:text-[#5B6A74]/70"
          />
        </div>

        <div className="hidden h-8 w-px bg-[#DDDCD3] md:block" />

        {/* Dates */}
        <div className="px-4 py-1.5">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-[#172B3A]">
            {pillar === "rides" ? "Pickup Date" : "Check-in"}
          </label>
          <input
            type="date"
            value={checkIn}
            onChange={(e) => setCheckIn(e.target.value)}
            className="bg-transparent text-xs font-medium text-[#2C4558] outline-none"
          />
        </div>

        <div className="hidden h-8 w-px bg-[#DDDCD3] md:block" />

        {/* Guests */}
        <div className="flex items-center justify-between gap-3 px-4 py-1.5">
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#172B3A]">
              {pillar === "rides" ? "Vehicles" : "Guests"}
            </span>
            <span className="text-xs font-semibold text-[#2C4558]">
              {guests} {pillar === "rides" ? "rider(s)" : "guests"}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setGuests((g) => Math.max(1, g - 1))}
              className="h-6 w-6 rounded-full border border-[#DDDCD3] text-xs font-bold text-[#172B3A] hover:bg-[#F7F4EF] cursor-pointer"
            >
              -
            </button>
            <button
              type="button"
              onClick={() => setGuests((g) => Math.min(12, g + 1))}
              className="h-6 w-6 rounded-full border border-[#DDDCD3] text-xs font-bold text-[#172B3A] hover:bg-[#F7F4EF] cursor-pointer"
            >
              +
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[#F36B45] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#a6553c] cursor-pointer"
        >
          <span>Search</span>
          <IconArrowRight className="h-4 w-4" />
        </button>
      </form>

      {/* Zero-Cost Internal Autocomplete Dropdown */}
      {open && suggestions.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-40 mt-2 rounded-[20px] border border-[#DDDCD3] bg-white p-2 shadow-[0_8px_28px_rgba(25,56,47,0.14)]">
          <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#5B6A74]">
            Internal Location Graph · Zero Places API Cost
          </p>
          {suggestions.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item)}
              className="flex w-full items-center justify-between rounded-[12px] px-3 py-2.5 text-left transition hover:bg-[#F7F4EF] cursor-pointer"
            >
              <div>
                <p className="text-sm font-semibold text-[#172B3A]">
                  {item.name}
                </p>
                <p className="text-xs text-[#5B6A74]">{item.subtitle}</p>
              </div>
              <span className="rounded-full bg-[#E5E9E8] px-2.5 py-0.5 text-[10px] font-bold text-[#2C4558]">
                {item.kind}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

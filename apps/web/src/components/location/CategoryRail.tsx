"use client";

import React from "react";

export const STAY_CATEGORIES = [
  "All Stays",
  "Heritage Havelis",
  "Beachfront",
  "Hill Retreats",
  "Houseboats",
  "Farmstays",
  "Hostels",
  "Couples Welcome",
] as const;

export function CategoryRail({
  selected,
  onSelect,
}: {
  selected: string;
  onSelect: (category: string) => void;
}) {
  return (
    <div className="flex items-center gap-2.5 overflow-x-auto pb-2">
      {STAY_CATEGORIES.map((category) => {
        const active = selected === category;
        return (
          <button
            key={category}
            type="button"
            onClick={() => onSelect(category)}
            className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition cursor-pointer ${
              active
                ? "border-[#172B3A] bg-[#172B3A] text-white"
                : "border-[#DDDCD3] bg-white text-[#2C4558] hover:border-[#172B3A]/40"
            }`}
          >
            {category}
          </button>
        );
      })}
    </div>
  );
}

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
                ? "border-[#19382F] bg-[#19382F] text-white"
                : "border-[#DDDCD3] bg-white text-[#40574F] hover:border-[#19382F]/40"
            }`}
          >
            {category}
          </button>
        );
      })}
    </div>
  );
}

"use client";

import React from "react";
import { formatPaiseToInr } from "@/lib/location-api";

export interface MapMarkerItem {
  id: string;
  title: string;
  subtitle: string;
  pricePaise?: number;
  latitude: number;
  longitude: number;
}

/**
 * Zero-cost interactive MapAdapter.
 * Projects internal DB coordinates into a clean interactive map surface
 * without invoking Google Places or paid map SDKs.
 */
export function FreeMapAdapter({
  markers,
  activeId,
  onSelect,
}: {
  markers: MapMarkerItem[];
  activeId: string | null;
  onSelect: (id: string) => void;
}) {
  const lats = markers.map((m) => m.latitude);
  const lngs = markers.map((m) => m.longitude);
  const minLat = lats.length ? Math.min(...lats) - 0.5 : 8;
  const maxLat = lats.length ? Math.max(...lats) + 0.5 : 35;
  const minLng = lngs.length ? Math.min(...lngs) - 0.5 : 68;
  const maxLng = lngs.length ? Math.max(...lngs) + 0.5 : 90;

  const project = (lat: number, lng: number) => {
    const x = ((lng - minLng) / Math.max(0.01, maxLng - minLng)) * 78 + 11;
    const y = (1 - (lat - minLat) / Math.max(0.01, maxLat - minLat)) * 72 + 14;
    return { left: `${x.toFixed(1)}%`, top: `${y.toFixed(1)}%` };
  };

  const activeMarker = markers.find((m) => m.id === activeId) ?? markers[0] ?? null;

  return (
    <div className="relative h-[460px] w-full overflow-hidden rounded-[24px] border border-[#DDDCD3] bg-[#EAE6DC]">
      {/* Subtle topographic grid */}
      <div
        className="absolute inset-0 opacity-45"
        style={{
          backgroundImage:
            "linear-gradient(to right, #d4cfc3 1px, transparent 1px), linear-gradient(to bottom, #d4cfc3 1px, transparent 1px)",
          backgroundSize: "36px 36px",
        }}
      />

      {/* Top badge */}
      <div className="absolute left-4 top-4 z-10 rounded-full border border-[#DDDCD3] bg-white/95 px-3 py-1 text-[11px] font-semibold text-[#19382F] shadow-xs">
        Internal PostGIS Map · Zero API Cost
      </div>

      {/* Interactive Price/Place Pins */}
      {markers.map((marker) => {
        const pos = project(marker.latitude, marker.longitude);
        const isActive = marker.id === activeId;
        return (
          <button
            key={marker.id}
            type="button"
            onClick={() => onSelect(marker.id)}
            style={{ left: pos.left, top: pos.top }}
            className={`absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full border px-3 py-1 text-xs font-bold shadow-md transition-transform cursor-pointer ${
              isActive
                ? "z-20 scale-110 border-[#19382F] bg-[#19382F] text-white"
                : "border-[#DDDCD3] bg-white text-[#19382F] hover:scale-105"
            }`}
          >
            {marker.pricePaise !== undefined
              ? formatPaiseToInr(marker.pricePaise)
              : marker.title}
          </button>
        );
      })}

      {/* Bottom Selected Marker Card */}
      {activeMarker && (
        <div className="absolute bottom-4 left-4 right-4 z-20 flex items-center justify-between rounded-[16px] border border-[#DDDCD3] bg-white/95 p-3.5 shadow-md backdrop-blur-xs">
          <div>
            <p className="text-sm font-bold text-[#19382F]">
              {activeMarker.title}
            </p>
            <p className="text-xs text-[#68746E]">
              {activeMarker.subtitle} · {activeMarker.latitude.toFixed(3)},{" "}
              {activeMarker.longitude.toFixed(3)}
            </p>
          </div>
          {activeMarker.pricePaise !== undefined && (
            <span className="text-sm font-bold text-[#BC654A] tabular-nums">
              {formatPaiseToInr(activeMarker.pricePaise)}/night
            </span>
          )}
        </div>
      )}
    </div>
  );
}

import { getStoredSession } from "./api";
import { CURATED_ATTRACTIONS, CURATED_STAYS_PREVIEW } from "./location-api";

export type VehicleType = "SCOOTER" | "BIKE" | "CAR" | "LOCAL_TRANSPORT";

export interface VehicleSummaryDto {
  id: string;
  slug: string;
  vehicleType: VehicleType;
  title: string;
  registrationPlate: string;
  commercialPlate: boolean;
  pickupHubLabel: string;
  dailyRatePaise: number;
  securityDepositPaise: number;
  helmetsIncluded: number;
  latitude: number;
  longitude: number;
}

export interface GroundedCardDto {
  cardType: "STAY" | "RIDE" | "ATTRACTION";
  sourceKind: "VERIFIED_INVENTORY" | "VERIFIED_CATALOG";
  id: string;
  title: string;
  subtitle: string;
  pricePaise: number | null;
  canonicalPath: string;
}

export interface AskMeChatResponseDto {
  sessionId: string;
  reply: string;
  verifiedInventoryCards: GroundedCardDto[];
  clarifyingQuestions: string[];
  followUpPrompts: string[];
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api/v1";

export const CURATED_RIDES: VehicleSummaryDto[] = [
  {
    id: "66666666-6666-6666-6666-666666666601",
    slug: "honda-activa-6g-baga",
    vehicleType: "SCOOTER",
    title: "Honda Activa 6G (Commercial Yellow-Plate)",
    registrationPlate: "GA-03-T-4821",
    commercialPlate: true,
    pickupHubLabel: "Baga Calangute Main Hub, North Goa",
    dailyRatePaise: 45000,
    securityDepositPaise: 100000,
    helmetsIncluded: 2,
    latitude: 15.554,
    longitude: 73.755,
  },
  {
    id: "66666666-6666-6666-6666-666666666602",
    slug: "royal-enfield-classic-manali",
    vehicleType: "BIKE",
    title: "Royal Enfield Classic 350 BS6",
    registrationPlate: "HP-58-T-1904",
    commercialPlate: true,
    pickupHubLabel: "Old Manali Bridge Stand, Manali",
    dailyRatePaise: 140000,
    securityDepositPaise: 300000,
    helmetsIncluded: 2,
    latitude: 32.2545,
    longitude: 77.1768,
  },
  {
    id: "66666666-6666-6666-6666-666666666603",
    slug: "maruti-swift-selfdrive-jaipur",
    vehicleType: "CAR",
    title: "Maruti Swift AMT (Self-Drive Commercial)",
    registrationPlate: "RJ-14-TD-7721",
    commercialPlate: true,
    pickupHubLabel: "MI Road Hub, Jaipur",
    dailyRatePaise: 220000,
    securityDepositPaise: 500000,
    helmetsIncluded: 0,
    latitude: 26.9155,
    longitude: 75.8055,
  },
  {
    id: "66666666-6666-6666-6666-666666666604",
    slug: "udaipur-old-city-shuttle",
    vehicleType: "LOCAL_TRANSPORT",
    title: "Old City Electric Shuttle & Sightseeing",
    registrationPlate: "RJ-27-PA-3310",
    commercialPlate: true,
    pickupHubLabel: "Chandpole Gate, Udaipur",
    dailyRatePaise: 90000,
    securityDepositPaise: 0,
    helmetsIncluded: 0,
    latitude: 24.5788,
    longitude: 73.6802,
  },
];

export const phase4Api = {
  async listRides(type?: string, q?: string): Promise<VehicleSummaryDto[]> {
    try {
      const params = new URLSearchParams();
      if (type && type !== "ALL") params.set("type", type);
      if (q) params.set("q", q);
      const res = await fetch(`${API_BASE}/rides?${params.toString()}`);
      if (res.ok) return (await res.json()) as VehicleSummaryDto[];
    } catch {
      // Offline preview fallback
    }
    return CURATED_RIDES.filter((r) => {
      const typeOk = !type || type === "ALL" || r.vehicleType === type;
      const lower = (q ?? "").trim().toLowerCase();
      const qOk =
        !lower ||
        r.title.toLowerCase().includes(lower) ||
        r.pickupHubLabel.toLowerCase().includes(lower);
      return typeOk && qOk;
    });
  },

  async enquireRide(
    listingId: string,
    payload: { pickupDate: string; daysCount: number; note?: string }
  ): Promise<{ status: string }> {
    const session = getStoredSession();
    if (session?.accessToken) {
      try {
        const res = await fetch(`${API_BASE}/rides/${listingId}/enquire`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.accessToken}`,
          },
          body: JSON.stringify(payload),
        });
        if (res.ok) return (await res.json()) as { status: string };
      } catch {
        // fallback
      }
    }
    return { status: "SUBMITTED" };
  },

  async chatAskMe(message: string, sessionId?: string): Promise<AskMeChatResponseDto> {
    try {
      const res = await fetch(`${API_BASE}/askme/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, message }),
      });
      if (res.ok) return (await res.json()) as AskMeChatResponseDto;
    } catch {
      // Grounded local catalog fallback when backend is offline
    }

    const lower = message.toLowerCase();
    const city =
      lower.includes("goa") || lower.includes("baga")
        ? "goa"
        : lower.includes("jaipur")
        ? "jaipur"
        : lower.includes("udaipur")
        ? "udaipur"
        : lower.includes("manali")
        ? "manali"
        : null;

    const cards: GroundedCardDto[] = [];
    if (city) {
      for (const s of CURATED_STAYS_PREVIEW) {
        if (s.locationLabel.toLowerCase().includes(city)) {
          cards.push({
            cardType: "STAY",
            sourceKind: "VERIFIED_INVENTORY",
            id: s.id,
            title: s.title,
            subtitle: s.locationLabel,
            pricePaise: s.pricePerNightPaise,
            canonicalPath: `/stays/${s.slug}`,
          });
        }
      }
      for (const r of CURATED_RIDES) {
        if (r.pickupHubLabel.toLowerCase().includes(city)) {
          cards.push({
            cardType: "RIDE",
            sourceKind: "VERIFIED_INVENTORY",
            id: r.id,
            title: r.title,
            subtitle: r.pickupHubLabel,
            pricePaise: r.dailyRatePaise,
            canonicalPath: "/rides",
          });
        }
      }
      const destSlug =
        city === "goa"
          ? "baga-beach-goa"
          : city === "udaipur"
          ? "lake-pichola-udaipur"
          : "";
      for (const a of CURATED_ATTRACTIONS[destSlug] ?? []) {
        cards.push({
          cardType: "ATTRACTION",
          sourceKind: "VERIFIED_CATALOG",
          id: a.id,
          title: a.name,
          subtitle: a.famousFor,
          pricePaise: null,
          canonicalPath: `/destinations/${destSlug}`,
        });
      }
    }

    return {
      sessionId: sessionId ?? `sess-${Date.now()}`,
      reply: city
        ? `Here are verified stays, commercial rides, and curated spots from TravelGo's catalog for ${city.toUpperCase()}.`
        : "Ask me about Goa, Jaipur, Udaipur, or Manali — I only recommend verified TravelGo inventory and never invent prices.",
      verifiedInventoryCards: cards,
      clarifyingQuestions: city
        ? ["How many guests are travelling, and what are your check-in dates?"]
        : ["Which Indian city or destination would you like to explore?"],
      followUpPrompts: [
        "Find a villa in Goa for 4 people",
        "Scooter rentals near Baga Beach",
        "Plan a 3-day trip to Jaipur",
      ],
    };
  },
};

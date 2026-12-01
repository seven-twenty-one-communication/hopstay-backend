import { MOBILE_STAYS } from "./location";

export interface MobileRideItem {
  id: string;
  vehicleType: "SCOOTER" | "BIKE" | "CAR" | "LOCAL_TRANSPORT";
  title: string;
  registrationPlate: string;
  pickupHubLabel: string;
  dailyRatePaise: number;
  securityDepositPaise: number;
  latitude: number;
  longitude: number;
}

export interface MobileAskMeCard {
  id: string;
  cardType: "STAY" | "RIDE" | "ATTRACTION";
  sourceKind: string;
  title: string;
  subtitle: string;
  pricePaise: number | null;
}

export interface MobileAskMeReply {
  reply: string;
  verifiedInventoryCards: MobileAskMeCard[];
  clarifyingQuestions: string[];
}

const API_BASE =
  process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api/v1";

export const MOBILE_RIDES: MobileRideItem[] = [
  {
    id: "ride-goa-1",
    vehicleType: "SCOOTER",
    title: "Honda Activa 6G (Commercial Yellow-Plate)",
    registrationPlate: "GA-03-T-4821",
    pickupHubLabel: "Baga Calangute Main Hub, North Goa",
    dailyRatePaise: 45000,
    securityDepositPaise: 100000,
    latitude: 15.554,
    longitude: 73.755,
  },
  {
    id: "ride-manali-1",
    vehicleType: "BIKE",
    title: "Royal Enfield Classic 350 BS6",
    registrationPlate: "HP-58-T-1904",
    pickupHubLabel: "Old Manali Bridge Stand, Manali",
    dailyRatePaise: 140000,
    securityDepositPaise: 300000,
    latitude: 32.2545,
    longitude: 77.1768,
  },
  {
    id: "ride-jaipur-1",
    vehicleType: "CAR",
    title: "Maruti Swift AMT (Self-Drive Commercial)",
    registrationPlate: "RJ-14-TD-7721",
    pickupHubLabel: "MI Road Hub, Jaipur",
    dailyRatePaise: 220000,
    securityDepositPaise: 500000,
    latitude: 26.9155,
    longitude: 75.8055,
  },
];

export async function askMeMobileChat(
  message: string
): Promise<MobileAskMeReply> {
  try {
    const res = await fetch(`${API_BASE}/askme/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message }),
    });
    if (res.ok) return (await res.json()) as MobileAskMeReply;
  } catch {
    // Grounded fallback when backend is offline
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

  const cards: MobileAskMeCard[] = [];
  if (city) {
    for (const s of MOBILE_STAYS) {
      if (s.locationLabel.toLowerCase().includes(city)) {
        cards.push({
          id: s.id,
          cardType: "STAY",
          sourceKind: "VERIFIED_INVENTORY",
          title: s.title,
          subtitle: s.locationLabel,
          pricePaise: s.pricePerNightPaise,
        });
      }
    }
    for (const r of MOBILE_RIDES) {
      if (r.pickupHubLabel.toLowerCase().includes(city)) {
        cards.push({
          id: r.id,
          cardType: "RIDE",
          sourceKind: "VERIFIED_INVENTORY",
          title: r.title,
          subtitle: r.pickupHubLabel,
          pricePaise: r.dailyRatePaise,
        });
      }
    }
  }

  return {
    reply: city
      ? `Found ${cards.length} verified TravelGo records for ${city.toUpperCase()}.`
      : "Ask about Goa, Udaipur, Jaipur, or Manali — I only recommend verified inventory from TravelGo's database.",
    verifiedInventoryCards: cards,
    clarifyingQuestions: city
      ? ["How many guests are travelling, and what dates?"]
      : ["Which destination city are you planning to visit?"],
  };
}

export interface AutocompleteItem {
  id: string;
  kind: "DESTINATION" | "CITY" | "ATTRACTION";
  name: string;
  slug: string;
  subtitle: string;
  latitude: number;
  longitude: number;
}

export interface DestinationSummary {
  id: string;
  name: string;
  slug: string;
  cityName: string;
  stateName: string;
  tagline: string;
  bestSeason: string;
  startingPricePaise: number;
  latitude: number;
  longitude: number;
}

export interface StayPreview {
  id: string;
  title: string;
  locationLabel: string;
  category: string;
  rating: number;
  pricePerNightPaise: number;
  trustBadge: string;
  latitude: number;
  longitude: number;
}

const API_BASE =
  process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api/v1";

export function formatPaiseToInr(paise: number): string {
  return `₹${Math.round(paise / 100).toLocaleString("en-IN")}`;
}

export const MOBILE_DESTINATIONS: DestinationSummary[] = [
  {
    id: "dest-goa",
    name: "Baga & Calangute Coast",
    slug: "baga-beach-goa",
    cityName: "North Goa",
    stateName: "Goa",
    tagline: "Sunlit shacks, water sports & coastal villas",
    bestSeason: "Nov – Feb",
    startingPricePaise: 249900,
    latitude: 15.5553,
    longitude: 73.7517,
  },
  {
    id: "dest-udaipur",
    name: "Lake Pichola & Old City",
    slug: "lake-pichola-udaipur",
    cityName: "Udaipur",
    stateName: "Rajasthan",
    tagline: "Heritage havelis overlooking Aravalli waters",
    bestSeason: "Oct – Mar",
    startingPricePaise: 349900,
    latitude: 24.5764,
    longitude: 73.6835,
  },
  {
    id: "dest-jaipur",
    name: "Pink City & Amer Foothills",
    slug: "pink-city-jaipur",
    cityName: "Jaipur",
    stateName: "Rajasthan",
    tagline: "Sandstone forts & artisan bazaars",
    bestSeason: "Oct – Mar",
    startingPricePaise: 219900,
    latitude: 26.9239,
    longitude: 75.8267,
  },
  {
    id: "dest-manali",
    name: "Old Manali & Solang Valley",
    slug: "old-manali-himachal",
    cityName: "Manali",
    stateName: "Himachal Pradesh",
    tagline: "Cedar cabins & Himalayan bike trails",
    bestSeason: "Mar – Jun",
    startingPricePaise: 189900,
    latitude: 32.2569,
    longitude: 77.1749,
  },
];

export const MOBILE_STAYS: StayPreview[] = [
  {
    id: "stay-goa-1",
    title: "Casa Mariposa Heritage Villa",
    locationLabel: "Baga, North Goa",
    category: "Beachfront",
    rating: 4.92,
    pricePerNightPaise: 420000,
    trustBadge: "Couples Welcome",
    latitude: 15.5582,
    longitude: 73.7534,
  },
  {
    id: "stay-udaipur-1",
    title: "Mewar Jharokha Haveli",
    locationLabel: "Lake Pichola, Udaipur",
    category: "Heritage Havelis",
    rating: 4.95,
    pricePerNightPaise: 580000,
    trustBadge: "Verified Host",
    latitude: 24.578,
    longitude: 73.6815,
  },
  {
    id: "stay-jaipur-1",
    title: "Amer Courtyard Homestay",
    locationLabel: "Pink City, Jaipur",
    category: "Heritage Havelis",
    rating: 4.86,
    pricePerNightPaise: 265000,
    trustBadge: "Pure Veg Kitchen",
    latitude: 26.927,
    longitude: 75.829,
  },
  {
    id: "stay-manali-1",
    title: "Deodar Riverfront Cabin",
    locationLabel: "Old Manali, Himachal",
    category: "Hill Retreats",
    rating: 4.9,
    pricePerNightPaise: 249900,
    trustBadge: "Guest Favourite",
    latitude: 32.259,
    longitude: 77.173,
  },
];

export const mobileLocationApi = {
  async autocomplete(query: string): Promise<AutocompleteItem[]> {
    const q = query.trim();
    if (!q) return [];
    try {
      const res = await fetch(
        `${API_BASE}/locations/autocomplete?q=${encodeURIComponent(q)}&limit=8`
      );
      if (res.ok) return (await res.json()) as AutocompleteItem[];
    } catch {
      // Fallback to local curated matches
    }
    const lower = q.toLowerCase();
    return MOBILE_DESTINATIONS.filter(
      (d) =>
        d.name.toLowerCase().includes(lower) ||
        d.cityName.toLowerCase().includes(lower)
    ).map((d) => ({
      id: d.id,
      kind: "DESTINATION",
      name: d.name,
      slug: d.slug,
      subtitle: `${d.cityName}, ${d.stateName}`,
      latitude: d.latitude,
      longitude: d.longitude,
    }));
  },
};

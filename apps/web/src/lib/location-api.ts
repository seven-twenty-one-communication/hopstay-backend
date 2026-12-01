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
  featured: boolean;
}

export interface AttractionItem {
  id: string;
  name: string;
  slug: string;
  category: string;
  description: string;
  famousFor: string;
  entryFeePaise: number;
  latitude: number;
  longitude: number;
  distanceKm: number | null;
}

export interface DestinationDetail {
  destination: DestinationSummary;
  nearbyAttractions: AttractionItem[];
}

export interface StayCatalogPreview {
  id: string;
  slug: string;
  title: string;
  destinationSlug: string;
  locationLabel: string;
  category: string;
  rating: number;
  reviewCount: number;
  pricePerNightPaise: number;
  trustBadge: string;
  latitude: number;
  longitude: number;
  gradient: string;
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api/v1";

export function formatPaiseToInr(paise: number): string {
  const rupees = Math.round(paise / 100);
  return `₹${rupees.toLocaleString("en-IN")}`;
}

export const CURATED_DESTINATIONS: DestinationSummary[] = [
  {
    id: "33333333-3333-3333-3333-333333333301",
    name: "Baga & Calangute Coast",
    slug: "baga-beach-goa",
    cityName: "North Goa",
    stateName: "Goa",
    tagline: "Sunlit shacks, water sports & coastal villas",
    bestSeason: "Nov – Feb",
    startingPricePaise: 249900,
    latitude: 15.5553,
    longitude: 73.7517,
    featured: true,
  },
  {
    id: "33333333-3333-3333-3333-333333333302",
    name: "Lake Pichola & Old City",
    slug: "lake-pichola-udaipur",
    cityName: "Udaipur",
    stateName: "Rajasthan",
    tagline: "Heritage havelis overlooking serene Aravalli waters",
    bestSeason: "Oct – Mar",
    startingPricePaise: 349900,
    latitude: 24.5764,
    longitude: 73.6835,
    featured: true,
  },
  {
    id: "33333333-3333-3333-3333-333333333303",
    name: "Pink City & Amer Foothills",
    slug: "pink-city-jaipur",
    cityName: "Jaipur",
    stateName: "Rajasthan",
    tagline: "Sandstone forts, stepwells & artisan bazaars",
    bestSeason: "Oct – Mar",
    startingPricePaise: 219900,
    latitude: 26.9239,
    longitude: 75.8267,
    featured: true,
  },
  {
    id: "33333333-3333-3333-3333-333333333304",
    name: "Old Manali & Solang Valley",
    slug: "old-manali-himachal",
    cityName: "Manali",
    stateName: "Himachal Pradesh",
    tagline: "Cedar cabins, river trails & Himalayan passes",
    bestSeason: "Mar – Jun, Dec – Feb",
    startingPricePaise: 189900,
    latitude: 32.2569,
    longitude: 77.1749,
    featured: true,
  },
];

export const CURATED_ATTRACTIONS: Record<string, AttractionItem[]> = {
  "baga-beach-goa": [
    {
      id: "44444444-4444-4444-4444-444444444401",
      name: "Baga Beach",
      slug: "baga-beach",
      category: "BEACH",
      description: "Popular North Goa stretch with water sports and evening shoreline shacks.",
      famousFor: "Parasailing, sunset shacks & Tito's Lane nightlife",
      entryFeePaise: 0,
      latitude: 15.5553,
      longitude: 73.7517,
      distanceKm: 0.2,
    },
    {
      id: "44444444-4444-4444-4444-444444444403",
      name: "Anjuna Flea & Coastline",
      slug: "anjuna-coastline",
      category: "MARKET",
      description: "Rocky headland and weekly market famous for bohemian crafts and cliffside cafes.",
      famousFor: "Cliffside sunsets & local Goan handicrafts",
      entryFeePaise: 0,
      latitude: 15.5736,
      longitude: 73.7407,
      distanceKm: 2.3,
    },
    {
      id: "44444444-4444-4444-4444-444444444402",
      name: "Chapora Fort",
      slug: "chapora-fort",
      category: "FORT",
      description: "17th-century red laterite fort overlooking Vagator Beach and the Chapora river mouth.",
      famousFor: "Panoramic Arabian Sea sunset views",
      entryFeePaise: 0,
      latitude: 15.6061,
      longitude: 73.7365,
      distanceKm: 5.9,
    },
  ],
  "lake-pichola-udaipur": [
    {
      id: "44444444-4444-4444-4444-444444444404",
      name: "City Palace Udaipur",
      slug: "city-palace-udaipur",
      category: "FORT",
      description: "400-year-old Mewar royal complex perched along the eastern bank of Lake Pichola.",
      famousFor: "Mor Chowk mosaics, museum courtyards & lake panoramas",
      entryFeePaise: 40000,
      latitude: 24.5764,
      longitude: 73.6835,
      distanceKm: 0.1,
    },
    {
      id: "44444444-4444-4444-4444-444444444405",
      name: "Ambrai Ghat",
      slug: "ambrai-ghat-udaipur",
      category: "LAKE",
      description: "Stone waterfront promenade offering direct reflections of City Palace across Pichola.",
      famousFor: "Golden-hour photography & lakeside strolls",
      entryFeePaise: 0,
      latitude: 24.5792,
      longitude: 73.6795,
      distanceKm: 0.5,
    },
  ],
};

export const CURATED_STAYS_PREVIEW: StayCatalogPreview[] = [
  {
    id: "stay-goa-1",
    slug: "casa-mariposa-baga",
    title: "Casa Mariposa Heritage Villa",
    destinationSlug: "baga-beach-goa",
    locationLabel: "Baga, North Goa",
    category: "Beachfront",
    rating: 4.92,
    reviewCount: 118,
    pricePerNightPaise: 420000,
    trustBadge: "Couples Welcome",
    latitude: 15.5582,
    longitude: 73.7534,
    gradient: "from-[#19382F] via-[#2b584b] to-[#BC654A]",
  },
  {
    id: "stay-udaipur-1",
    slug: "mewar-jharokha-haveli",
    title: "Mewar Jharokha Haveli",
    destinationSlug: "lake-pichola-udaipur",
    locationLabel: "Lake Pichola, Udaipur",
    category: "Heritage Havelis",
    rating: 4.95,
    reviewCount: 84,
    pricePerNightPaise: 580000,
    trustBadge: "Verified Host",
    latitude: 24.578,
    longitude: 73.6815,
    gradient: "from-[#40574F] via-[#7f5a4b] to-[#BC654A]",
  },
  {
    id: "stay-jaipur-1",
    slug: "amer-courtyard-suite",
    title: "Amer Courtyard Homestay",
    destinationSlug: "pink-city-jaipur",
    locationLabel: "Pink City, Jaipur",
    category: "Heritage Havelis",
    rating: 4.86,
    reviewCount: 62,
    pricePerNightPaise: 265000,
    trustBadge: "Pure Veg Kitchen",
    latitude: 26.927,
    longitude: 75.829,
    gradient: "from-[#BC654A] via-[#8c4f3c] to-[#19382F]",
  },
  {
    id: "stay-manali-1",
    slug: "deodar-pine-cabin",
    title: "Deodar Riverfront Cabin",
    destinationSlug: "old-manali-himachal",
    locationLabel: "Old Manali, Himachal",
    category: "Hill Retreats",
    rating: 4.9,
    reviewCount: 95,
    pricePerNightPaise: 249900,
    trustBadge: "Guest Favourite",
    latitude: 32.259,
    longitude: 77.173,
    gradient: "from-[#19382F] via-[#52765B] to-[#40574F]",
  },
];

export const locationApi = {
  async autocomplete(query: string): Promise<AutocompleteItem[]> {
    const q = query.trim();
    if (!q) return [];
    try {
      const res = await fetch(
        `${API_BASE}/locations/autocomplete?q=${encodeURIComponent(q)}&limit=8`
      );
      if (res.ok) return (await res.json()) as AutocompleteItem[];
    } catch {
      // Fallback to local curated matches if backend is offline
    }
    const lower = q.toLowerCase();
    return CURATED_DESTINATIONS.filter(
      (d) =>
        d.name.toLowerCase().includes(lower) ||
        d.cityName.toLowerCase().includes(lower) ||
        d.stateName.toLowerCase().includes(lower)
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

  async listDestinations(): Promise<DestinationSummary[]> {
    try {
      const res = await fetch(`${API_BASE}/locations/destinations`);
      if (res.ok) return (await res.json()) as DestinationSummary[];
    } catch {
      // Offline preview fallback
    }
    return CURATED_DESTINATIONS;
  },

  async getDestinationBySlug(slug: string): Promise<DestinationDetail | null> {
    try {
      const res = await fetch(
        `${API_BASE}/locations/destinations/${encodeURIComponent(slug)}`
      );
      if (res.ok) return (await res.json()) as DestinationDetail;
    } catch {
      // Offline preview fallback
    }
    const dest = CURATED_DESTINATIONS.find((d) => d.slug === slug);
    if (!dest) return null;
    return {
      destination: dest,
      nearbyAttractions: CURATED_ATTRACTIONS[slug] ?? [],
    };
  },
};

import { apiRequest } from "./client";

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
  imageUrl?: string | null;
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

export interface StaySummary {
  id: string;
  slug: string;
  title: string;
  propertyType: string;
  categoryLabel: string;
  locationLabel: string;
  basePricePaise: number;
  cleaningFeePaise: number;
  maxGuests: number;
  trustBadge: string;
  ratingAvg: number;
  reviewCount: number;
  latitude: number;
  longitude: number;
  imageUrl?: string | null;
}

export interface StayDetail {
  summary: StaySummary;
  description: string;
  bedrooms: number;
  bathrooms: number;
  amenities: string[];
  houseRules: string[];
  cancellationPolicy: string;
}

export interface VehicleSummary {
  id: string;
  slug: string;
  vehicleType: string;
  title: string;
  registrationPlate: string;
  commercialPlate: boolean;
  pickupHubLabel: string;
  dailyRatePaise: number;
  securityDepositPaise: number;
  helmetsIncluded: number;
  latitude: number;
  longitude: number;
  imageUrl?: string | null;
}

export interface BookingResponse {
  id: string;
  bookingRef: string;
  propertyId: string;
  propertyTitle: string;
  locationLabel: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  guestsCount: number;
  baseAmountPaise: number;
  cleaningFeePaise: number;
  serviceFeePaise: number;
  gstPaise: number;
  totalAmountPaise: number;
  status: string;
  holdExpiresAt: string;
}

export interface WishlistToggleResponse {
  propertyId: string;
  saved: boolean;
}

export interface VehicleEnquiryResponse {
  id: string;
  listingId: string;
  pickupDate: string;
  daysCount: number;
  status: string;
}

export const marketplaceApi = {
  listDestinations(): Promise<DestinationSummary[]> {
    return apiRequest("/locations/destinations");
  },

  getDestination(slug: string): Promise<DestinationDetail> {
    return apiRequest(`/locations/destinations/${encodeURIComponent(slug)}`);
  },

  listStays(query?: string): Promise<StaySummary[]> {
    const params = query?.trim() ? `?q=${encodeURIComponent(query.trim())}` : "";
    return apiRequest(`/stays${params}`);
  },

  getStay(slug: string): Promise<StayDetail> {
    return apiRequest(`/stays/${encodeURIComponent(slug)}`);
  },

  listVehicles(type?: string, query?: string): Promise<VehicleSummary[]> {
    const params = new URLSearchParams();
    if (type) params.set("type", type);
    if (query?.trim()) params.set("q", query.trim());
    const search = params.toString();
    return apiRequest(`/rides${search ? `?${search}` : ""}`);
  },

  listWishlist(accessToken: string): Promise<string[]> {
    return apiRequest("/wishlist", {}, accessToken);
  },

  toggleWishlist(
    propertyId: string,
    accessToken: string
  ): Promise<WishlistToggleResponse> {
    return apiRequest(
      `/wishlist/${encodeURIComponent(propertyId)}/toggle`,
      { method: "POST" },
      accessToken
    );
  },

  createStayBooking(
    payload: {
      propertyId: string;
      checkInDate: string;
      checkOutDate: string;
      guestsCount: number;
    },
    accessToken: string
  ): Promise<BookingResponse> {
    return apiRequest(
      "/bookings/stays",
      { method: "POST", body: JSON.stringify(payload) },
      accessToken
    );
  },

  listTrips(accessToken: string): Promise<BookingResponse[]> {
    return apiRequest("/bookings/my-trips", {}, accessToken);
  },

  enquireVehicle(
    listingId: string,
    payload: { pickupDate: string; daysCount: number; note?: string },
    accessToken: string
  ): Promise<VehicleEnquiryResponse> {
    return apiRequest(
      `/rides/${encodeURIComponent(listingId)}/enquire`,
      { method: "POST", body: JSON.stringify(payload) },
      accessToken
    );
  },
};

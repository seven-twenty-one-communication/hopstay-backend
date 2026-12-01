import { getStoredSession } from "./api";
import { CURATED_STAYS_PREVIEW } from "./location-api";

export interface StayDetailDto {
  summary: {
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
  };
  description: string;
  bedrooms: number;
  bathrooms: number;
  amenities: string[];
  houseRules: string[];
  cancellationPolicy: string;
}

export interface BookingDto {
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
  status: "AWAITING_PAYMENT" | "CONFIRMED" | "CANCELLED" | "EXPIRED";
  holdExpiresAt: string;
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api/v1";

const LOCAL_BOOKINGS_KEY = "travellgo_local_bookings_preview";

function readLocalBookings(): BookingDto[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_BOOKINGS_KEY);
    return raw ? (JSON.parse(raw) as BookingDto[]) : [];
  } catch {
    return [];
  }
}

function writeLocalBookings(items: BookingDto[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LOCAL_BOOKINGS_KEY, JSON.stringify(items));
}

export function calculateStayBreakdown(
  basePricePaise: number,
  cleaningFeePaise: number,
  nights: number
) {
  const safeNights = Math.max(1, nights);
  const baseAmountPaise = basePricePaise * safeNights;
  const serviceFeePaise = Math.round(baseAmountPaise * 0.1);
  const gstRate = basePricePaise <= 750000 ? 0.12 : 0.18;
  const gstPaise = Math.round((baseAmountPaise + cleaningFeePaise) * gstRate);
  const totalAmountPaise =
    baseAmountPaise + cleaningFeePaise + serviceFeePaise + gstPaise;
  return {
    nights: safeNights,
    baseAmountPaise,
    cleaningFeePaise,
    serviceFeePaise,
    gstPaise,
    gstRatePercent: gstRate * 100,
    totalAmountPaise,
  };
}

export const stayBookingApi = {
  async getStayBySlug(slug: string): Promise<StayDetailDto | null> {
    try {
      const res = await fetch(`${API_BASE}/stays/${encodeURIComponent(slug)}`);
      if (res.ok) return (await res.json()) as StayDetailDto;
    } catch {
      // Fallback to curated preview
    }
    const found = CURATED_STAYS_PREVIEW.find((s) => s.slug === slug);
    if (!found) return null;
    return {
      summary: {
        id: found.id,
        slug: found.slug,
        title: found.title,
        propertyType: "HOMESTAY",
        categoryLabel: found.category,
        locationLabel: found.locationLabel,
        basePricePaise: found.pricePerNightPaise,
        cleaningFeePaise: 50000,
        maxGuests: 6,
        trustBadge: found.trustBadge,
        ratingAvg: found.rating,
        reviewCount: found.reviewCount,
        latitude: found.latitude,
        longitude: found.longitude,
      },
      description:
        "Thoughtfully curated Indian stay with verified host standards, transparent INR pricing, and local discovery nearby.",
      bedrooms: 2,
      bathrooms: 2,
      amenities: [
        "High-speed Wi-Fi",
        "Air conditioning",
        "Free scooty parking",
        "Power backup",
        "Filtered RO water",
      ],
      houseRules: [
        "Check-in 2:00 PM · Check-out 11:00 AM",
        "Valid govt ID at check-in",
        "Quiet hours after 11:00 PM",
      ],
      cancellationPolicy: "Free cancellation up to 48 hours before check-in",
    };
  },

  async createStayBooking(payload: {
    propertyId: string;
    propertyTitle: string;
    locationLabel: string;
    basePricePaise: number;
    cleaningFeePaise: number;
    checkInDate: string;
    checkOutDate: string;
    nights: number;
    guestsCount: number;
  }): Promise<BookingDto> {
    const session = getStoredSession();
    if (session?.accessToken) {
      try {
        const res = await fetch(`${API_BASE}/bookings/stays`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.accessToken}`,
          },
          body: JSON.stringify({
            propertyId: payload.propertyId,
            checkInDate: payload.checkInDate,
            checkOutDate: payload.checkOutDate,
            guestsCount: payload.guestsCount,
          }),
        });
        if (res.ok) return (await res.json()) as BookingDto;
      } catch {
        // Fallback to local preview hold if offline
      }
    }

    const calc = calculateStayBreakdown(
      payload.basePricePaise,
      payload.cleaningFeePaise,
      payload.nights
    );
    const id = `bk-${Date.now()}`;
    const booking: BookingDto = {
      id,
      bookingRef: `TG-STAY-${Math.floor(1000 + Math.random() * 9000)}`,
      propertyId: payload.propertyId,
      propertyTitle: payload.propertyTitle,
      locationLabel: payload.locationLabel,
      checkInDate: payload.checkInDate,
      checkOutDate: payload.checkOutDate,
      nights: calc.nights,
      guestsCount: payload.guestsCount,
      baseAmountPaise: calc.baseAmountPaise,
      cleaningFeePaise: calc.cleaningFeePaise,
      serviceFeePaise: calc.serviceFeePaise,
      gstPaise: calc.gstPaise,
      totalAmountPaise: calc.totalAmountPaise,
      status: "AWAITING_PAYMENT",
      holdExpiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    };
    writeLocalBookings([booking, ...readLocalBookings()]);
    return booking;
  },

  async getBooking(bookingId: string): Promise<BookingDto | null> {
    const session = getStoredSession();
    if (session?.accessToken) {
      try {
        const res = await fetch(
          `${API_BASE}/bookings/${encodeURIComponent(bookingId)}`,
          {
            headers: { Authorization: `Bearer ${session.accessToken}` },
          }
        );
        if (res.ok) return (await res.json()) as BookingDto;
      } catch {
        // fallback
      }
    }
    return readLocalBookings().find((b) => b.id === bookingId) ?? null;
  },

  async confirmPayment(bookingId: string): Promise<BookingDto | null> {
    const session = getStoredSession();
    if (session?.accessToken) {
      try {
        const res = await fetch(
          `${API_BASE}/bookings/${encodeURIComponent(bookingId)}/confirm-payment`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${session.accessToken}`,
            },
            body: JSON.stringify({
              providerPaymentId: `pay_${Date.now()}`,
            }),
          }
        );
        if (res.ok) return (await res.json()) as BookingDto;
      } catch {
        // fallback
      }
    }

    const updated = readLocalBookings().map((b) =>
      b.id === bookingId ? { ...b, status: "CONFIRMED" as const } : b
    );
    writeLocalBookings(updated);
    return updated.find((b) => b.id === bookingId) ?? null;
  },

  async cancelBooking(bookingId: string): Promise<void> {
    const session = getStoredSession();
    if (session?.accessToken) {
      try {
        await fetch(
          `${API_BASE}/bookings/${encodeURIComponent(bookingId)}/cancel`,
          {
            method: "POST",
            headers: { Authorization: `Bearer ${session.accessToken}` },
          }
        );
      } catch {
        // fallback
      }
    }
    const updated = readLocalBookings().map((b) =>
      b.id === bookingId ? { ...b, status: "CANCELLED" as const } : b
    );
    writeLocalBookings(updated);
  },

  async listMyTrips(): Promise<BookingDto[]> {
    const session = getStoredSession();
    if (session?.accessToken) {
      try {
        const res = await fetch(`${API_BASE}/bookings/my-trips`, {
          headers: { Authorization: `Bearer ${session.accessToken}` },
        });
        if (res.ok) return (await res.json()) as BookingDto[];
      } catch {
        // fallback
      }
    }
    return readLocalBookings();
  },
};

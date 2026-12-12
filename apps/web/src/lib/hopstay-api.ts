import { getStoredSession, setStoredSession } from "./api";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api/v1";

export class ApiClientError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
  }
}

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
  withAuth = false
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);

  try {
    const headers = new Headers(options.headers);
    if (options.body && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    if (withAuth) {
      const session = getStoredSession();
      if (session?.accessToken) {
        headers.set("Authorization", `Bearer ${session.accessToken}`);
      }
    }

    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
    });

    if (res.status === 401 && withAuth) {
      const session = getStoredSession();
      if (session?.refreshToken) {
        const refreshRes = await fetch(`${API_BASE}/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken: session.refreshToken }),
        });
        if (refreshRes.ok) {
          const tokens = (await refreshRes.json()) as {
            accessToken: string;
            refreshToken: string;
            userId: string;
            roles: string[];
          };
          setStoredSession(tokens);
          headers.set("Authorization", `Bearer ${tokens.accessToken}`);
          const retry = await fetch(`${API_BASE}${path}`, {
            ...options,
            headers,
          });
          if (!retry.ok) {
            throw await toApiError(retry);
          }
          if (retry.status === 204) return undefined as T;
          return (await retry.json()) as T;
        }
        setStoredSession(null);
      }
    }

    if (!res.ok) {
      throw await toApiError(res);
    }

    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof ApiClientError) throw err;
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiClientError("Request timed out. Please try again.", 408, "TIMEOUT");
    }
    throw new ApiClientError(
      err instanceof Error ? err.message : "Network error communicating with Hopstay backend.",
      0,
      "NETWORK_ERROR"
    );
  } finally {
    clearTimeout(timeout);
  }
}

async function toApiError(res: Response): Promise<ApiClientError> {
  try {
    const body = (await res.json()) as {
      detail?: string;
      message?: string;
      title?: string;
      code?: string;
    };
    return new ApiClientError(
      body.detail ?? body.message ?? body.title ?? `Request failed (${res.status})`,
      res.status,
      body.code
    );
  } catch {
    return new ApiClientError(`Request failed (${res.status})`, res.status);
  }
}

export const hopstayApi = {
  // Public Explore & Catalog
  listDestinations: () => requestJson<Array<Record<string, unknown>>>("/locations/destinations"),
  listStays: (q?: string) =>
    requestJson<Array<Record<string, unknown>>>(
      `/stays${q ? `?q=${encodeURIComponent(q)}` : ""}`
    ),
  getStayBySlug: (slug: string) =>
    requestJson<Record<string, unknown>>(`/stays/${encodeURIComponent(slug)}`),
  listRides: (type?: string) =>
    requestJson<Array<Record<string, unknown>>>(
      `/rides${type ? `?type=${encodeURIComponent(type)}` : ""}`
    ),
  listDining: (city?: string) =>
    requestJson<Array<Record<string, unknown>>>(
      `/explore/dining${city ? `?city=${encodeURIComponent(city)}` : ""}`
    ),
  listExperiences: (city?: string) =>
    requestJson<Array<Record<string, unknown>>>(
      `/explore/experiences${city ? `?city=${encodeURIComponent(city)}` : ""}`
    ),

  // Ask Me AI
  chatAskMe: (message: string, sessionId?: string) =>
    requestJson<{
      sessionId: string;
      reply: string;
      verifiedInventoryCards: Array<{
        cardType: string;
        sourceKind: string;
        id: string;
        title: string;
        subtitle: string;
        pricePaise: number | null;
        canonicalPath: string;
      }>;
      clarifyingQuestions: string[];
    }>("/askme/chat", {
      method: "POST",
      body: JSON.stringify({ message, sessionId }),
    }),

  // Auth & Profile
  requestOtp: (channel: "PHONE" | "EMAIL", target: string) =>
    requestJson<{ challengeId: string; expiresInSeconds: number }>("/auth/otp/request", {
      method: "POST",
      body: JSON.stringify({ channel, target }),
    }),
  verifyOtp: (payload: {
    challengeId: string;
    code: string;
    acceptTerms: boolean;
    acceptPrivacy: boolean;
  }) =>
    requestJson<{
      userId: string;
      accessToken: string;
      refreshToken: string;
      roles: string[];
    }>("/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  loginWithGoogle: (payload: {
    email: string;
    displayName?: string;
    acceptTerms: boolean;
    acceptPrivacy: boolean;
  }) =>
    requestJson<{
      userId: string;
      accessToken: string;
      refreshToken: string;
      roles: string[];
    }>("/auth/google", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateProfile: (payload: { displayName?: string; preferredLanguage?: string }) =>
    requestJson<void>(
      "/users/me/profile",
      { method: "PATCH", body: JSON.stringify(payload) },
      true
    ),

  // Booking, DigiLocker & Trips
  createStayBooking: (payload: {
    propertyId: string;
    checkInDate: string;
    checkOutDate: string;
    guestsCount: number;
  }) =>
    requestJson<Record<string, unknown>>(
      "/bookings/stays",
      { method: "POST", body: JSON.stringify(payload) },
      true
    ),
  initiateDigiLocker: (bookingId: string | null, docType: "AADHAAR_MASKED" | "DRIVING_LICENSE") =>
    requestJson<{ verificationId: string; status: string; redirectUrl: string }>(
      "/verifications/digilocker/initiate",
      { method: "POST", body: JSON.stringify({ bookingId, docType }) },
      true
    ),
  completeDigiLocker: (verificationId: string, authCode: string) =>
    requestJson<{ verificationId: string; maskedIdentifier: string; status: string }>(
      `/verifications/digilocker/${verificationId}/complete`,
      { method: "POST", body: JSON.stringify({ authCode }) },
      true
    ),
  confirmPayment: (bookingId: string, providerPaymentId: string) =>
    requestJson<Record<string, unknown>>(
      `/bookings/${bookingId}/confirm-payment`,
      { method: "POST", body: JSON.stringify({ providerPaymentId }) },
      true
    ),
  myTrips: () =>
    requestJson<Array<Record<string, unknown>>>("/bookings/my-trips", {}, true),

  // Rides Enquiry
  enquireRide: (listingId: string, pickupDate: string, daysCount: number, note?: string) =>
    requestJson<{ id: string; status: string }>(
      `/rides/${listingId}/enquire`,
      { method: "POST", body: JSON.stringify({ pickupDate, daysCount, note }) },
      true
    ),

  // Portals & Admin CMS
  createPartnerProperty: (payload: Record<string, unknown>) =>
    requestJson<{ propertyId: string }>(
      "/partner/properties",
      { method: "POST", body: JSON.stringify(payload) },
      true
    ),
  createVendorVehicle: (payload: Record<string, unknown>) =>
    requestJson<{ vehicleId: string }>(
      "/vendor/vehicles",
      { method: "POST", body: JSON.stringify(payload) },
      true
    ),
  listHandovers: () =>
    requestJson<Array<Record<string, unknown>>>("/vendor/handovers", {}, true),
  transitionHandover: (id: string, status: string) =>
    requestJson<Record<string, unknown>>(
      `/vendor/handovers/${id}/transition`,
      { method: "POST", body: JSON.stringify({ status }) },
      true
    ),
  listCmsGuides: () =>
    requestJson<Array<Record<string, unknown>>>("/admin/cms/guides", {}, true),
  publishCmsGuide: (id: string) =>
    requestJson<Record<string, unknown>>(
      `/admin/cms/guides/${id}/publish`,
      { method: "POST" },
      true
    ),
};

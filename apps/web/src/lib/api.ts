export type OtpChannel = "EMAIL" | "PHONE";
export type ActiveRole = "GUEST" | "HOST" | "VEHICLE_PROVIDER";

export interface OtpChallenge {
  challengeId: string;
  expiresInSeconds: number;
}

export interface AuthTokens {
  userId: string;
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresInSeconds: number;
  roles: string[];
}

export interface RoleRequestItem {
  id: string;
  role: string;
  status: string;
  createdAt: string;
}

export interface ProfileResponse {
  userId: string;
  email: string | null;
  phone: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  displayName: string | null;
  preferredLanguage: string | null;
  roles: string[];
  roleRequests: RoleRequestItem[];
}

export interface ConsentResponse {
  type: string;
  policyVersion: string;
  accepted: boolean;
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api/v1";

const STORAGE_KEY = "travellgo_auth_session";

export interface StoredSession {
  accessToken: string;
  refreshToken: string;
  userId: string;
  roles: string[];
}

export function getStoredSession(): StoredSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredSession) : null;
  } catch {
    return null;
  }
}

export function setStoredSession(session: StoredSession | null): void {
  if (typeof window === "undefined") return;
  if (!session) {
    window.localStorage.removeItem(STORAGE_KEY);
    return;
  }
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  withAuth = false
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }

  if (withAuth) {
    const session = getStoredSession();
    if (session?.accessToken) {
      headers.set("Authorization", `Bearer ${session.accessToken}`);
    }
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (response.status === 401 && withAuth) {
    const refreshed = await tryRefreshToken();
    if (refreshed) {
      headers.set("Authorization", `Bearer ${refreshed.accessToken}`);
      const retry = await fetch(`${API_BASE}${path}`, {
        ...options,
        headers,
      });
      if (!retry.ok) {
        throw new Error(await extractErrorMessage(retry));
      }
      if (retry.status === 204) return undefined as T;
      return (await retry.json()) as T;
    }
  }

  if (!response.ok) {
    throw new Error(await extractErrorMessage(response));
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

async function extractErrorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as {
      detail?: string;
      message?: string;
      title?: string;
    };
    return data.detail ?? data.message ?? data.title ?? `Request failed (${response.status})`;
  } catch {
    return `Request failed (${response.status})`;
  }
}

async function tryRefreshToken(): Promise<AuthTokens | null> {
  const session = getStoredSession();
  if (!session?.refreshToken) return null;
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: session.refreshToken }),
    });
    if (!res.ok) {
      setStoredSession(null);
      return null;
    }
    const tokens = (await res.json()) as AuthTokens;
    setStoredSession({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      userId: tokens.userId,
      roles: tokens.roles,
    });
    return tokens;
  } catch {
    return null;
  }
}

export const identityApi = {
  requestOtp(channel: OtpChannel, target: string): Promise<OtpChallenge> {
    return apiFetch<OtpChallenge>("/auth/otp/request", {
      method: "POST",
      body: JSON.stringify({ channel, target }),
    });
  },

  verifyOtp(payload: {
    challengeId: string;
    code: string;
    acceptTerms: boolean;
    acceptPrivacy: boolean;
  }): Promise<AuthTokens> {
    return apiFetch<AuthTokens>("/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  loginWithGoogle(payload: {
    email: string;
    displayName?: string;
    idToken?: string;
    acceptTerms: boolean;
    acceptPrivacy: boolean;
  }): Promise<AuthTokens> {
    return apiFetch<AuthTokens>("/auth/google", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  logout(): Promise<void> {
    return apiFetch<void>("/auth/logout", { method: "POST" }, true);
  },

  getProfile(): Promise<ProfileResponse> {
    return apiFetch<ProfileResponse>("/users/me", { method: "GET" }, true);
  },

  updateProfile(payload: {
    displayName?: string;
    preferredLanguage?: string;
  }): Promise<void> {
    return apiFetch<void>(
      "/users/me/profile",
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      },
      true
    );
  },

  requestRole(role: "HOST" | "VEHICLE_PROVIDER"): Promise<RoleRequestItem> {
    return apiFetch<RoleRequestItem>(
      "/users/me/role-requests",
      {
        method: "POST",
        body: JSON.stringify({ role }),
      },
      true
    );
  },

  updateConsent(type: string, accepted: boolean): Promise<ConsentResponse> {
    return apiFetch<ConsentResponse>(
      `/users/me/consents/${encodeURIComponent(type)}`,
      {
        method: "PUT",
        body: JSON.stringify({ accepted }),
      },
      true
    );
  },
};

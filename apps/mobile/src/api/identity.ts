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

export interface ProfileResponse {
  userId: string;
  email: string | null;
  phone: string | null;
  emailVerified: boolean;
  phoneVerified: boolean;
  displayName: string | null;
  preferredLanguage: string | null;
  roles: string[];
}

const API_BASE =
  process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api/v1";

async function requestJson<T>(
  path: string,
  options: RequestInit = {},
  accessToken?: string | null
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = (await res.json()) as { detail?: string; message?: string };
      message = body.detail ?? body.message ?? message;
    } catch {
      // ignore parse failure
    }
    throw new Error(message);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const mobileIdentityApi = {
  requestOtp(channel: OtpChannel, target: string): Promise<OtpChallenge> {
    return requestJson<OtpChallenge>("/auth/otp/request", {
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
    return requestJson<AuthTokens>("/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  loginWithGoogle(payload: {
    email: string;
    displayName?: string;
    acceptTerms: boolean;
    acceptPrivacy: boolean;
  }): Promise<AuthTokens> {
    return requestJson<AuthTokens>("/auth/google", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  getProfile(accessToken: string): Promise<ProfileResponse> {
    return requestJson<ProfileResponse>("/users/me", { method: "GET" }, accessToken);
  },

  updateProfile(
    accessToken: string,
    payload: { displayName?: string; preferredLanguage?: string }
  ): Promise<void> {
    return requestJson<void>(
      "/users/me/profile",
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      },
      accessToken
    );
  },
};

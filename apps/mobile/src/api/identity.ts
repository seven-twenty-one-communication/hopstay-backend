import { apiRequest } from "./client";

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

export interface RoleRequest {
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
  roleRequests: RoleRequest[];
}

export const mobileIdentityApi = {
  requestOtp(channel: OtpChannel, target: string): Promise<OtpChallenge> {
    return apiRequest("/auth/otp/request", {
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
    return apiRequest("/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  getProfile(accessToken: string): Promise<ProfileResponse> {
    return apiRequest("/users/me", { method: "GET" }, accessToken);
  },

  updateProfile(
    accessToken: string,
    payload: { displayName?: string; preferredLanguage?: string }
  ): Promise<void> {
    return apiRequest(
      "/users/me/profile",
      { method: "PATCH", body: JSON.stringify(payload) },
      accessToken
    );
  },

  requestRole(
    accessToken: string,
    role: "HOST" | "VEHICLE_PROVIDER"
  ): Promise<RoleRequest> {
    return apiRequest(
      "/users/me/role-requests",
      { method: "POST", body: JSON.stringify({ role }) },
      accessToken
    );
  },

  logout(accessToken: string): Promise<void> {
    return apiRequest("/auth/logout", { method: "POST" }, accessToken);
  },
};

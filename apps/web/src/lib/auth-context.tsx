"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  ActiveRole,
  AuthTokens,
  getStoredSession,
  identityApi,
  ProfileResponse,
  setStoredSession,
} from "./api";

interface AuthContextValue {
  profile: ProfileResponse | null;
  roles: string[];
  activeRole: ActiveRole;
  isAuthenticated: boolean;
  isLoading: boolean;
  setActiveRole: (role: ActiveRole) => void;
  completeLogin: (tokens: AuthTokens) => Promise<void>;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const ACTIVE_ROLE_KEY = "travellgo_active_role";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [roles, setRoles] = useState<string[]>([]);
  const [activeRole, setActiveRoleState] = useState<ActiveRole>("GUEST");
  const [isLoading, setIsLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    const session = getStoredSession();
    if (!session) {
      setProfile(null);
      setRoles([]);
      setIsLoading(false);
      return;
    }

    try {
      const me = await identityApi.getProfile();
      setProfile(me);
      setRoles(me.roles ?? ["GUEST"]);
      if (typeof window !== "undefined") {
        const savedRole = window.localStorage.getItem(ACTIVE_ROLE_KEY) as ActiveRole | null;
        if (savedRole === "GUEST" || savedRole === "HOST" || savedRole === "VEHICLE_PROVIDER") {
          setActiveRoleState(savedRole);
        }
      }
    } catch {
      setStoredSession(null);
      setProfile(null);
      setRoles([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const session = getStoredSession();
    if (!session) {
      queueMicrotask(() => {
        if (active) setIsLoading(false);
      });
      return () => {
        active = false;
      };
    }

    identityApi
      .getProfile()
      .then((me) => {
        if (!active) return;
        setProfile(me);
        setRoles(me.roles ?? ["GUEST"]);
        const savedRole = window.localStorage.getItem(ACTIVE_ROLE_KEY) as ActiveRole | null;
        if (savedRole === "GUEST" || savedRole === "HOST" || savedRole === "VEHICLE_PROVIDER") {
          setActiveRoleState(savedRole);
        }
      })
      .catch(() => {
        if (!active) return;
        setStoredSession(null);
        setProfile(null);
        setRoles([]);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const setActiveRole = useCallback((role: ActiveRole) => {
    setActiveRoleState(role);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(ACTIVE_ROLE_KEY, role);
    }
  }, []);

  const completeLogin = useCallback(
    async (tokens: AuthTokens) => {
      setStoredSession({
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        userId: tokens.userId,
        roles: tokens.roles,
      });
      setRoles(tokens.roles);
      await refreshProfile();
    },
    [refreshProfile]
  );

  const signOut = useCallback(async () => {
    try {
      await identityApi.logout();
    } catch {
      // Clear local state regardless of network status
    } finally {
      setStoredSession(null);
      setProfile(null);
      setRoles([]);
      setActiveRole("GUEST");
    }
  }, [setActiveRole]);

  const value = useMemo<AuthContextValue>(
    () => ({
      profile,
      roles,
      activeRole,
      isAuthenticated: Boolean(profile),
      isLoading,
      setActiveRole,
      completeLogin,
      refreshProfile,
      signOut,
    }),
    [profile, roles, activeRole, isLoading, setActiveRole, completeLogin, refreshProfile, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}

import React, { useState } from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView, StyleSheet, View } from "react-native";
import {
  useFonts,
  Outfit_600SemiBold,
  Outfit_700Bold,
} from "@expo-google-fonts/outfit";
import {
  HankenGrotesk_400Regular,
  HankenGrotesk_600SemiBold,
} from "@expo-google-fonts/hanken-grotesk";
import { RedditMono_500Medium } from "@expo-google-fonts/reddit-mono";
import { stitchColors } from "./src/theme/stitch";
import { ActiveRole, AuthTokens, mobileIdentityApi, ProfileResponse } from "./src/api/identity";
import { WelcomeAuthScreen } from "./src/screens/WelcomeAuthScreen";
import { TabsShell } from "./src/screens/TabsShell";

export default function App() {
  const [fontsLoaded] = useFonts({
    "Outfit-SemiBold": Outfit_600SemiBold,
    "Outfit-Bold": Outfit_700Bold,
    "HankenGrotesk-Regular": HankenGrotesk_400Regular,
    "HankenGrotesk-SemiBold": HankenGrotesk_600SemiBold,
    "RedditMono-Medium": RedditMono_500Medium,
  });

  const [showAuth, setShowAuth] = useState(true);
  const [hasEnteredApp, setHasEnteredApp] = useState(false);
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [activeRole, setActiveRole] = useState<ActiveRole>("GUEST");

  async function loadProfile(token: string) {
    try {
      setProfile(await mobileIdentityApi.getProfile(token));
    } catch {
      setProfile(null);
    }
  }

  async function handleAuthenticated(tokens: AuthTokens) {
    setAccessToken(tokens.accessToken);
    await loadProfile(tokens.accessToken);
    setHasEnteredApp(true);
    setShowAuth(false);
  }

  async function handleSignOut() {
    if (accessToken) await mobileIdentityApi.logout(accessToken);
    setAccessToken(null);
    setProfile(null);
    setActiveRole("GUEST");
    setShowAuth(true);
    setHasEnteredApp(false);
  }

  if (!fontsLoaded) {
    return <View style={styles.safeArea} />;
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      {hasEnteredApp ? (
        <View style={styles.appContent}>
          <TabsShell
            profile={profile}
            activeRole={activeRole}
            onChangeRole={setActiveRole}
            accessToken={accessToken}
            onOpenAuth={() => setShowAuth(true)}
            onSignOut={handleSignOut}
            onRetryProfile={() => {
              if (accessToken) void loadProfile(accessToken);
            }}
          />
          {showAuth ? (
            <View style={styles.authOverlay}>
              <WelcomeAuthScreen
                onAuthenticated={handleAuthenticated}
                onContinueAsGuest={() => setShowAuth(false)}
              />
            </View>
          ) : null}
        </View>
      ) : (
        <WelcomeAuthScreen
          onAuthenticated={handleAuthenticated}
          onContinueAsGuest={() => {
            setHasEnteredApp(true);
            setShowAuth(false);
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: stitchColors.surface,
  },
  appContent: { flex: 1 },
  authOverlay: { ...StyleSheet.absoluteFill, backgroundColor: stitchColors.surface },
});

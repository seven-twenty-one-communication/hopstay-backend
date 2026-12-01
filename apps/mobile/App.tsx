import React, { useState } from "react";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView, StyleSheet } from "react-native";
import { colors } from "@travellgo/design-tokens";
import { ActiveRole, AuthTokens, mobileIdentityApi, ProfileResponse } from "./src/api/identity";
import { WelcomeAuthScreen } from "./src/screens/WelcomeAuthScreen";
import { TabsShell } from "./src/screens/TabsShell";

export default function App() {
  const [showAuth, setShowAuth] = useState(true);
  const [profile, setProfile] = useState<ProfileResponse | null>(null);
  const [activeRole, setActiveRole] = useState<ActiveRole>("GUEST");

  async function handleAuthenticated(tokens: AuthTokens) {
    try {
      const me = await mobileIdentityApi.getProfile(tokens.accessToken);
      setProfile(me);
    } catch {
      setProfile({
        userId: tokens.userId,
        email: null,
        phone: null,
        emailVerified: false,
        phoneVerified: true,
        displayName: "Indian Travelgo Member",
        preferredLanguage: "en-IN",
        roles: tokens.roles,
      });
    }
    setShowAuth(false);
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      {showAuth ? (
        <WelcomeAuthScreen
          onAuthenticated={(tokens) => void handleAuthenticated(tokens)}
          onContinueAsGuest={() => setShowAuth(false)}
        />
      ) : (
        <TabsShell
          profile={profile}
          activeRole={activeRole}
          onChangeRole={setActiveRole}
          onOpenAuth={() => setShowAuth(true)}
          onSignOut={() => {
            setProfile(null);
            setActiveRole("GUEST");
            setShowAuth(true);
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.paper,
  },
});

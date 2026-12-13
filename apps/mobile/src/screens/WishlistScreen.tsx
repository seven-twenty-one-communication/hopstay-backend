import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { marketplaceApi, StaySummary } from "../api/marketplace";
import { formatPaiseToInr } from "../api/location";
import { StitchReferenceImage } from "../components/StitchReferenceImage";
import { stitchColors, stitchRadii, stitchSpacing, stitchTypography } from "../theme/stitch";
import { useAppNavigation } from "./TabsShell";

export function WishlistScreen({
  accessToken,
  onRequireAuth,
}: {
  accessToken: string | null;
  onRequireAuth: () => void;
}) {
  const { selectTab, navigate } = useAppNavigation();
  const [stays, setStays] = useState<StaySummary[]>([]);
  const [loading, setLoading] = useState(Boolean(accessToken));
  const [error, setError] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [removeError, setRemoveError] = useState(false);

  const loadWishlist = useCallback(async () => {
    if (!accessToken) {
      setStays([]);
      setLoading(false);
      setError(false);
      return;
    }
    setLoading(true);
    setError(false);
    try {
      const [savedIds, allStays] = await Promise.all([
        marketplaceApi.listWishlist(accessToken),
        marketplaceApi.listStays(),
      ]);
      const saved = new Set(savedIds);
      setStays(allStays.filter((stay) => saved.has(stay.id)));
    } catch {
      setStays([]);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [accessToken]);

  useEffect(() => {
    void loadWishlist();
  }, [loadWishlist]);

  async function removeStay(stayId: string) {
    if (!accessToken) return;
    setRemovingId(stayId);
    setRemoveError(false);
    try {
      const result = await marketplaceApi.toggleWishlist(stayId, accessToken);
      if (!result.saved) setStays((current) => current.filter((stay) => stay.id !== stayId));
    } catch {
      setRemoveError(true);
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headline}>Your wishlist</Text>
          <Text style={styles.bodyText}>Stays saved from Hopstay</Text>
        </View>
        <MaterialIcons name="favorite" size={23} color={stitchColors.primaryAccessible} />
      </View>

      {!accessToken ? (
        <View style={styles.state}>
          <MaterialIcons name="favorite-border" size={38} color={stitchColors.primaryAccessible} />
          <Text style={styles.stateTitle}>Sign in to see saved stays</Text>
          <Text style={styles.bodyText}>Save Hopstay stays and find them here later.</Text>
          <Pressable style={styles.primaryButton} onPress={onRequireAuth}>
            <Text style={styles.primaryText}>Sign in</Text>
          </Pressable>
        </View>
      ) : loading ? (
        <View style={styles.state}>
          <ActivityIndicator size="large" color={stitchColors.primary} />
          <Text style={styles.bodyText}>Loading saved stays...</Text>
        </View>
      ) : error ? (
        <View style={styles.state}>
          <MaterialIcons name="cloud-off" size={36} color={stitchColors.error} />
          <Text style={styles.stateTitle}>We couldn’t load your wishlist</Text>
          <Text style={styles.bodyText}>Check your connection and try again.</Text>
          <Pressable style={styles.primaryButton} onPress={() => void loadWishlist()}>
            <Text style={styles.primaryText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <>
          {removeError ? (
            <View style={styles.removeError}>
              <Text style={styles.removeErrorText}>Couldn’t update your wishlist. Please try again.</Text>
            </View>
          ) : null}
          <FlatList
            data={stays}
            keyExtractor={(item) => item.id}
            contentContainerStyle={stays.length ? styles.list : styles.emptyList}
            renderItem={({ item }) => (
              <View style={styles.stayCard}>
                <Pressable
                  style={styles.stayDetails}
                  onPress={() => navigate("StayDetail", { slug: item.slug })}
                  accessibilityRole="button"
                  accessibilityLabel={`View ${item.title}, ${formatPaiseToInr(item.basePricePaise)} per night`}
                >
                  <StitchReferenceImage kind="villa" imageUri={item.imageUrl} style={styles.artwork} illustrative={!item.imageUrl} />
                  <View style={styles.stayCopy}>
                    <Text style={styles.stayTitle} numberOfLines={2}>{item.title}</Text>
                    <Text style={styles.bodyText}>{item.locationLabel}</Text>
                    <Text style={styles.price}>{formatPaiseToInr(item.basePricePaise)} / night</Text>
                    {item.reviewCount > 0 ? (
                      <Text style={styles.bodyText}>★ {item.ratingAvg.toFixed(1)} ({item.reviewCount} reviews)</Text>
                    ) : null}
                  </View>
                </Pressable>
                <Pressable
                  style={styles.removeButton}
                  onPress={() => void removeStay(item.id)}
                  disabled={removingId === item.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${item.title} from wishlist`}
                  accessibilityState={{ disabled: removingId === item.id, busy: removingId === item.id }}
                >
                  {removingId === item.id ? (
                    <ActivityIndicator size="small" color={stitchColors.primaryAccessible} />
                  ) : (
                    <MaterialIcons name="favorite" size={21} color={stitchColors.primaryAccessible} />
                  )}
                </Pressable>
              </View>
            )}
            ListEmptyComponent={
              <View style={styles.state}>
                <MaterialIcons name="favorite-border" size={38} color={stitchColors.primaryAccessible} />
                <Text style={styles.stateTitle}>Your wishlist is empty</Text>
                <Text style={styles.bodyText}>Save a Hopstay stay from Explore to compare it later.</Text>
                <Pressable style={styles.primaryButton} onPress={() => selectTab("explore")}>
                  <Text style={styles.primaryText}>Explore stays</Text>
                </Pressable>
              </View>
            }
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: stitchColors.surface },
  header: { minHeight: 76, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: stitchSpacing.gutterMd, borderBottomWidth: 1, borderBottomColor: stitchColors.outlineVariant },
  headline: { ...stitchTypography.headlineLgMobile, color: stitchColors.onSurface },
  bodyText: { ...stitchTypography.bodySm, color: stitchColors.onSurfaceVariant },
  list: { padding: 16, gap: 12 },
  emptyList: { flexGrow: 1, justifyContent: "center" },
  state: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 28 },
  stateTitle: { ...stitchTypography.headlineSm, color: stitchColors.onSurface, textAlign: "center" },
  primaryButton: { minHeight: 48, justifyContent: "center", alignItems: "center", marginTop: 6, paddingHorizontal: 24, borderRadius: stitchRadii.full, backgroundColor: stitchColors.primary },
  primaryText: { ...stitchTypography.labelLg, color: stitchColors.onPrimary },
  stayCard: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderWidth: 1, borderColor: stitchColors.outlineVariant, borderRadius: stitchRadii.md, backgroundColor: stitchColors.surfaceContainerLowest },
  stayDetails: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  artwork: { width: 82, height: 82, alignItems: "center", justifyContent: "center", borderRadius: stitchRadii.default, backgroundColor: stitchColors.surfaceContainer },
  stayCopy: { flex: 1, gap: 4 },
  stayTitle: { ...stitchTypography.titleMd, color: stitchColors.onSurface },
  price: { ...stitchTypography.monoMd, color: stitchColors.onSurface },
  removeButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  removeError: { marginHorizontal: 16, marginTop: 12, padding: 12, borderRadius: stitchRadii.default, backgroundColor: stitchColors.errorContainer },
  removeErrorText: { ...stitchTypography.bodySm, color: stitchColors.error },
});

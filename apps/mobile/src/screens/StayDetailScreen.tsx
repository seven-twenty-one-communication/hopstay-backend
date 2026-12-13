import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { marketplaceApi, StayDetail, VehicleSummary } from "../api/marketplace";
import { formatPaiseToInr } from "../api/location";
import { StitchReferenceImage } from "../components/StitchReferenceImage";
import { stitchColors, stitchRadii, stitchSpacing, stitchTypography } from "../theme/stitch";
import { useAppNavigation } from "./TabsShell";

export function StayDetailScreen({
  slug,
  checkInDate,
  checkOutDate,
  guestsCount,
  accessToken,
  onRequireAuth,
}: {
  slug?: string;
  checkInDate?: string;
  checkOutDate?: string;
  guestsCount?: number;
  accessToken: string | null;
  onRequireAuth: () => void;
}) {
  const { navigate, goBack } = useAppNavigation();
  const [detail, setDetail] = useState<StayDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [saved, setSaved] = useState(false);
  const [wishlistError, setWishlistError] = useState(false);
  const [wishlistReady, setWishlistReady] = useState(false);
  const [wishlistBusy, setWishlistBusy] = useState(false);
  const [nearbyVehicles, setNearbyVehicles] = useState<VehicleSummary[]>([]);
  const [vehiclesLoading, setVehiclesLoading] = useState(false);
  const [vehiclesError, setVehiclesError] = useState(false);
  const [vehiclesRetry, setVehiclesRetry] = useState(0);

  const loadStay = useCallback(async () => {
    if (!slug) {
      setDetail(null);
      setLoading(false);
      setError(true);
      return;
    }
    setLoading(true);
    setError(false);
    setDetail(null);
    try {
      setDetail(await marketplaceApi.getStay(slug));
    } catch {
      setDetail(null);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadStay();
  }, [loadStay]);

  useEffect(() => {
    let active = true;
    if (!detail) {
      setNearbyVehicles([]);
      return () => {
        active = false;
      };
    }
    setVehiclesLoading(true);
    setVehiclesError(false);
    marketplaceApi.listVehicles(undefined, detail.summary.locationLabel).then(
      (vehicles) => {
        if (active) setNearbyVehicles(vehicles.slice(0, 3));
      },
      () => {
        if (active) setVehiclesError(true);
      }
    ).finally(() => {
      if (active) setVehiclesLoading(false);
    });
    return () => {
      active = false;
    };
  }, [detail, vehiclesRetry]);

  useEffect(() => {
    let active = true;
    if (!accessToken || !detail) {
      setSaved(false);
      setWishlistError(false);
      setWishlistReady(false);
      return () => {
        active = false;
      };
    }
    marketplaceApi.listWishlist(accessToken).then(
      (savedIds) => {
        if (active) {
          setSaved(savedIds.includes(detail.summary.id));
          setWishlistReady(true);
        }
      },
      () => {
        if (active) {
          setWishlistError(true);
          setWishlistReady(false);
        }
      }
    );
    return () => {
      active = false;
    };
  }, [accessToken, detail]);

  async function toggleSavedStay() {
    if (!accessToken) {
      onRequireAuth();
      return;
    }
    if (!detail || !wishlistReady || wishlistBusy) return;
    setWishlistBusy(true);
    setWishlistError(false);
    try {
      const result = await marketplaceApi.toggleWishlist(detail.summary.id, accessToken);
      setSaved(result.saved);
      setWishlistReady(true);
    } catch {
      setWishlistError(true);
      setWishlistReady(false);
    } finally {
      setWishlistBusy(false);
    }
  }

  async function retryWishlistStatus() {
    if (!accessToken || !detail || wishlistBusy) return;
    setWishlistBusy(true);
    setWishlistError(false);
    try {
      const savedIds = await marketplaceApi.listWishlist(accessToken);
      setSaved(savedIds.includes(detail.summary.id));
      setWishlistReady(true);
    } catch {
      setWishlistError(true);
      setWishlistReady(false);
    } finally {
      setWishlistBusy(false);
    }
  }

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Pressable
          style={styles.iconButton}
          onPress={goBack}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          hitSlop={6}
        >
          <MaterialIcons name="arrow-back" size={21} color={stitchColors.onSurface} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {detail?.summary.title ?? "Stay details"}
        </Text>
        <Pressable
          style={styles.iconButton}
          onPress={() => void toggleSavedStay()}
          disabled={!detail || wishlistBusy || (Boolean(accessToken) && !wishlistReady)}
          accessibilityRole="button"
          accessibilityLabel={saved ? "Remove stay from wishlist" : "Save stay to wishlist"}
          accessibilityState={{ disabled: !detail || wishlistBusy || (Boolean(accessToken) && !wishlistReady), busy: wishlistBusy }}
        >
          <MaterialIcons
            name={saved ? "favorite" : "favorite-border"}
            size={20}
            color={saved ? stitchColors.primaryAccessible : stitchColors.onSurface}
          />
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.fullState}>
          <ActivityIndicator size="large" color={stitchColors.primary} />
          <Text style={styles.bodyText}>Loading stay details...</Text>
        </View>
      ) : error || !detail ? (
        <View style={styles.fullState}>
          <MaterialIcons name="hotel" size={34} color={stitchColors.primaryAccessible} />
          <Text style={styles.stateTitle}>We couldn’t load this stay</Text>
          <Text style={styles.bodyText}>Check your connection and try again.</Text>
          <Pressable style={styles.retryButton} onPress={() => void loadStay()}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <ScrollView contentContainerStyle={styles.content}>
            <View style={styles.gallery}>
              <StitchReferenceImage kind="villa" imageUri={detail.summary.imageUrl} style={styles.galleryMain} illustrative={!detail.summary.imageUrl} />
              <StitchReferenceImage kind="bedroom" style={styles.gallerySide} illustrative />
            </View>

            <View style={styles.section}>
              <Text style={styles.headline}>{detail.summary.title}</Text>
              <View style={styles.summaryRow}>
                <Text style={styles.bodyText}>{detail.summary.locationLabel}</Text>
                <Text style={styles.rating}>
                  {detail.summary.reviewCount > 0
                    ? `★ ${detail.summary.ratingAvg.toFixed(1)} (${detail.summary.reviewCount})`
                    : "No reviews yet"}
                </Text>
              </View>
              <Text style={styles.bodyText}>
                {detail.summary.propertyType}
                {detail.summary.maxGuests > 0 ? ` · Up to ${detail.summary.maxGuests} guests` : ""}
              </Text>
              {detail.summary.trustBadge ? (
                <View style={styles.badge}>
                  <MaterialIcons name="verified" size={15} color={stitchColors.onSecondaryContainer} />
                  <Text style={styles.badgeText}>{detail.summary.trustBadge}</Text>
                </View>
              ) : null}
            </View>

            <View style={styles.divider} />

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>About this stay</Text>
              <Text style={styles.bodyText}>
                {detail.description || "No description has been added for this stay yet."}
              </Text>
            </View>

            {wishlistError ? (
              <View style={styles.policyCard}>
                <Text style={styles.bodyText}>
                  Wishlist status couldn’t be updated. Check your connection and try again.
                </Text>
                <Pressable onPress={() => void retryWishlistStatus()} style={styles.retryButton}>
                  <Text style={styles.retryText}>Retry wishlist status</Text>
                </Pressable>
              </View>
            ) : null}

            <View style={styles.hostCard}>
              <View style={styles.hostIcon}>
                <MaterialIcons name="home" size={24} color={stitchColors.primaryAccessible} />
              </View>
              <View style={styles.hostCopy}>
                <Text style={styles.title}>Hopstay accommodation partner</Text>
                <Text style={styles.bodyText}>Partner details are shared after they are available from Hopstay.</Text>
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>What this stay offers</Text>
              {detail.amenities.length ? (
                <View style={styles.chipGrid}>
                  {detail.amenities.map((amenity) => (
                    <View key={amenity} style={styles.amenityChip}>
                      <MaterialIcons name="check" size={17} color={stitchColors.primaryAccessible} />
                      <Text style={styles.amenityText}>{amenity}</Text>
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={styles.bodyText}>Amenities have not been listed for this stay.</Text>
              )}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>House rules</Text>
              {detail.houseRules.length ? (
                detail.houseRules.map((rule, index) => (
                  <View key={`${index}-${rule}`} style={styles.ruleRow}>
                    <MaterialIcons name="check" size={17} color={stitchColors.onSurfaceVariant} />
                    <Text style={styles.bodyText}>{rule}</Text>
                  </View>
                ))
              ) : (
                <Text style={styles.bodyText}>No house rules have been added.</Text>
              )}
            </View>

            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Nearby rides</Text>
                <MaterialIcons name="two-wheeler" size={20} color={stitchColors.secondary} />
              </View>
              {vehiclesLoading ? (
                <View style={styles.inlineState}>
                  <ActivityIndicator color={stitchColors.primary} />
                  <Text style={styles.bodyText}>Checking nearby rentals...</Text>
                </View>
              ) : vehiclesError ? (
                <View style={styles.policyCard}>
                  <Text style={styles.bodyText}>Nearby rides couldn’t be loaded.</Text>
                  <Pressable
                    style={styles.secondaryButton}
                    onPress={() => {
                      setVehiclesRetry((retry) => retry + 1);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Retry nearby rides"
                  >
                    <Text style={styles.retryText}>Retry</Text>
                  </Pressable>
                </View>
              ) : nearbyVehicles.length ? (
                nearbyVehicles.map((vehicle) => (
                  <Pressable
                    key={vehicle.id}
                    style={styles.rideCard}
                    onPress={() => navigate("RentalBooking", { vehicle })}
                    accessibilityRole="button"
                    accessibilityLabel={`View ${vehicle.title}, ${formatPaiseToInr(vehicle.dailyRatePaise)} per day`}
                  >
                    <StitchReferenceImage
                      kind={vehicle.vehicleType.toUpperCase().includes("CAR") ? "car" : "scooter"}
                      imageUri={vehicle.imageUrl}
                      style={styles.rideImage}
                      illustrative={!vehicle.imageUrl}
                    />
                    <View style={styles.rideCopy}>
                      <Text style={styles.title} numberOfLines={1}>{vehicle.title}</Text>
                      <Text style={styles.bodyText}>{vehicle.pickupHubLabel}</Text>
                      <Text style={styles.price}>{formatPaiseToInr(vehicle.dailyRatePaise)} / day</Text>
                    </View>
                  </Pressable>
                ))
              ) : (
                <Text style={styles.bodyText}>No nearby rentals are listed for this area yet.</Text>
              )}
            </View>

            <View style={styles.policyCard}>
              <Text style={styles.title}>Cancellation policy</Text>
              <Text style={styles.bodyText}>
                {detail.cancellationPolicy || "Cancellation terms have not been provided."}
              </Text>
            </View>
          </ScrollView>

          <View style={styles.bottomBar}>
            <View>
              <Text style={styles.price}>
                {formatPaiseToInr(detail.summary.basePricePaise)}
                <Text style={styles.priceUnit}> / night</Text>
              </Text>
              <Text style={styles.bodyText}>Final total is calculated by Hopstay</Text>
            </View>
            <Pressable
              style={styles.reserveButton}
              onPress={() => navigate("Checkout", {
                stay: detail.summary,
                checkInDate,
                checkOutDate,
                guestsCount,
              })}
              accessibilityRole="button"
              accessibilityLabel={`Continue to reserve ${detail.summary.title}`}
            >
              <Text style={styles.reserveText}>Reserve stay</Text>
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: stitchColors.surface },
  header: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: stitchColors.outlineVariant,
    backgroundColor: stitchColors.surfaceContainerLowest,
  },
  iconButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  headerTitle: { ...stitchTypography.titleMd, color: stitchColors.onSurface, flex: 1, textAlign: "center" },
  fullState: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28, gap: 12 },
  stateTitle: { ...stitchTypography.headlineSm, color: stitchColors.onSurface },
  bodyText: { ...stitchTypography.bodyMd, color: stitchColors.onSurfaceVariant },
  content: { padding: stitchSpacing.gutterMd, gap: stitchSpacing.gutterLg, paddingBottom: 120 },
  gallery: { height: 236, flexDirection: "row", gap: 8 },
  galleryMain: { flex: 2, borderRadius: stitchRadii.md },
  gallerySide: { flex: 1, borderRadius: stitchRadii.md },
  imageNote: { ...stitchTypography.bodySm, color: stitchColors.onSurfaceVariant },
  section: { gap: 10 },
  headline: { ...stitchTypography.headlineLgMobile, color: stitchColors.onSurface },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  rating: { ...stitchTypography.labelMd, color: stitchColors.onSurface },
  badge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    minHeight: 30,
    borderRadius: stitchRadii.full,
    backgroundColor: stitchColors.secondaryContainer,
  },
  badgeText: { ...stitchTypography.labelSm, color: stitchColors.onSecondaryContainer },
  divider: { height: 1, backgroundColor: stitchColors.outlineVariant },
  sectionTitle: { ...stitchTypography.headlineSm, color: stitchColors.onSurface },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  inlineState: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 10 },
  rideCard: { minHeight: 96, flexDirection: "row", overflow: "hidden", borderWidth: 1, borderColor: stitchColors.outlineVariant, borderRadius: stitchRadii.md, backgroundColor: stitchColors.surfaceContainerLowest },
  rideImage: { width: 116 },
  rideCopy: { flex: 1, justifyContent: "center", gap: 5, padding: 12 },
  secondaryButton: { minHeight: 44, alignSelf: "flex-start", justifyContent: "center", paddingHorizontal: 16 },
  hostCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: stitchRadii.md,
    borderWidth: 1,
    borderColor: stitchColors.outlineVariant,
    backgroundColor: stitchColors.surfaceContainerLowest,
  },
  hostIcon: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: stitchColors.surfaceVariant },
  hostCopy: { flex: 1, gap: 4 },
  title: { ...stitchTypography.titleMd, color: stitchColors.onSurface },
  chipGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  amenityChip: { flexDirection: "row", alignItems: "center", gap: 7, minHeight: 42, paddingHorizontal: 12, borderRadius: stitchRadii.default, backgroundColor: stitchColors.surfaceContainerLowest, borderWidth: 1, borderColor: stitchColors.outlineVariant },
  amenityText: { ...stitchTypography.bodySm, color: stitchColors.onSurface },
  ruleRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  policyCard: { padding: 16, gap: 8, borderRadius: stitchRadii.md, backgroundColor: stitchColors.surfaceContainerLow },
  price: { ...stitchTypography.monoMd, color: stitchColors.onSurface, fontSize: 16 },
  priceUnit: { ...stitchTypography.bodySm, color: stitchColors.onSurfaceVariant },
  bottomBar: {
    minHeight: 76,
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: stitchColors.outlineVariant,
    backgroundColor: stitchColors.surfaceContainerLowest,
  },
  reserveButton: { minHeight: 48, justifyContent: "center", paddingHorizontal: 22, borderRadius: stitchRadii.full, backgroundColor: stitchColors.primary },
  reserveText: { ...stitchTypography.labelLg, color: stitchColors.onPrimary },
  retryButton: { minHeight: 48, justifyContent: "center", paddingHorizontal: 24, borderRadius: stitchRadii.full, backgroundColor: stitchColors.primary },
  retryText: { ...stitchTypography.labelLg, color: stitchColors.onPrimary },
});

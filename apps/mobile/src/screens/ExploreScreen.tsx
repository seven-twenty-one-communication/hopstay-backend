import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { AttractionItem, DestinationDetail, StaySummary, VehicleSummary } from "../api/marketplace";
import { formatPaiseToInr } from "../api/location";
import { marketplaceApi } from "../api/marketplace";
import { StitchReferenceImage } from "../components/StitchReferenceImage";
import { stitchColors, stitchRadii, stitchSpacing, stitchTypography } from "../theme/stitch";
import { useAppNavigation } from "./TabsShell";

type InventoryMode = "stays" | "scooters" | "cars";

export function ExploreScreen({
  slug,
  checkInDate,
  checkOutDate,
  guestsCount,
}: {
  slug?: string;
  checkInDate?: string;
  checkOutDate?: string;
  guestsCount?: number;
}) {
  const { goBack, selectTab, navigate } = useAppNavigation();
  const [detail, setDetail] = useState<DestinationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [stays, setStays] = useState<StaySummary[]>([]);
  const [vehicles, setVehicles] = useState<VehicleSummary[]>([]);
  const [inventoryLoading, setInventoryLoading] = useState(false);
  const [inventoryError, setInventoryError] = useState(false);
  const [inventoryRetry, setInventoryRetry] = useState(0);
  const [inventoryMode, setInventoryMode] = useState<InventoryMode>("stays");

  const loadDestination = useCallback(async () => {
    if (!slug) {
      setLoading(false);
      setError(true);
      return;
    }
    setLoading(true);
    setError(false);
    try {
      setDetail(await marketplaceApi.getDestination(slug));
    } catch {
      setDetail(null);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadDestination();
  }, [loadDestination]);

  useEffect(() => {
    let active = true;
    if (!detail) return () => { active = false; };
    setInventoryLoading(true);
    setInventoryError(false);
    Promise.all([
      marketplaceApi.listStays(detail.destination.cityName || detail.destination.name),
      marketplaceApi.listVehicles(undefined, detail.destination.cityName || detail.destination.name),
    ]).then(
      ([loadedStays, loadedVehicles]) => {
        if (active) {
          setStays(loadedStays);
          setVehicles(loadedVehicles);
        }
      },
      () => {
        if (active) setInventoryError(true);
      }
    ).finally(() => {
      if (active) setInventoryLoading(false);
    });
    return () => {
      active = false;
    };
  }, [detail, inventoryRetry]);

  async function handleShare() {
    if (!detail) return;
    await Share.share({
      message: `${detail.destination.name}, ${detail.destination.stateName} — ${detail.destination.tagline}`,
    });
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
          {detail?.destination.name ?? "Explore destination"}
        </Text>
        <View style={styles.headerActions}>
          <Pressable
            style={styles.iconButton}
            onPress={() => void handleShare()}
            disabled={!detail}
            accessibilityRole="button"
            accessibilityLabel="Share destination guide"
            hitSlop={6}
          >
            <MaterialIcons name="share" size={19} color={stitchColors.onSurface} />
          </Pressable>
          <Pressable
            style={styles.iconButton}
            onPress={() => selectTab("askme")}
            accessibilityRole="button"
            accessibilityLabel="Ask Me about this destination"
            hitSlop={6}
          >
            <MaterialIcons name="auto-awesome" size={19} color={stitchColors.primaryAccessible} />
          </Pressable>
        </View>
      </View>

      {loading ? (
        <View style={styles.fullState}>
          <ActivityIndicator size="large" color={stitchColors.primary} />
          <Text style={styles.bodyText}>Loading this destination guide...</Text>
        </View>
      ) : error || !detail ? (
        <View style={styles.fullState}>
          <MaterialIcons name="travel-explore" size={34} color={stitchColors.primaryAccessible} />
          <Text style={styles.title}>We couldn’t load this destination</Text>
          <Text style={styles.bodyText}>
            Check your connection and try again. Only Hopstay destination records are shown.
          </Text>
          <Pressable style={styles.retryButton} onPress={() => void loadDestination()}>
            <Text style={styles.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          {`${detail.destination.name} ${detail.destination.slug}`.toLowerCase().includes("goa") ? (
            <StitchReferenceImage kind="goa" imageUri={detail.destination.imageUrl} style={styles.heroArtwork} />
          ) : (
            <View style={styles.heroArtwork}>
              <MaterialIcons name="landscape" size={54} color={stitchColors.primaryAccessible} />
            </View>
          )}
          <View style={styles.destinationIntro}>
            {detail.destination.bestSeason ? (
              <View style={styles.seasonBadge}>
                <Text style={styles.seasonText}>Best time: {detail.destination.bestSeason}</Text>
              </View>
            ) : null}
            <Text style={styles.headline}>{detail.destination.name}, {detail.destination.stateName}</Text>
            <Text style={styles.bodyText}>{detail.destination.tagline}</Text>
          </View>

          <View style={styles.destinationModes}>
            {([
              ["stays", "Stays", "hotel"],
              ["scooters", "Scooties", "two-wheeler"],
              ["cars", "Cars", "directions-car"],
            ] as const).map(([value, label, icon]) => (
              <Pressable
                key={value}
                style={[styles.destinationMode, inventoryMode === value && styles.destinationModeActive]}
                onPress={() => setInventoryMode(value)}
                accessibilityRole="tab"
                accessibilityState={{ selected: inventoryMode === value }}
              >
                <MaterialIcons
                  name={icon}
                  size={16}
                  color={inventoryMode === value ? stitchColors.onPrimary : stitchColors.secondary}
                />
                <Text style={inventoryMode === value ? styles.destinationModeActiveText : styles.destinationModeText}>
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.aiCallout}>
            <MaterialIcons name="auto-awesome" size={20} color={stitchColors.primaryAccessible} />
            <View style={styles.aiCopy}>
              <Text style={styles.title}>Plan a visit with Ask Me</Text>
              <Text style={styles.bodyText}>
                Ask for ideas grounded in this destination and current Hopstay inventory.
              </Text>
            </View>
            <Pressable
              style={styles.aiButton}
              onPress={() => selectTab("askme")}
              accessibilityRole="button"
            >
              <Text style={styles.aiButtonText}>Ask Me</Text>
            </Pressable>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Places to explore</Text>
              <Text style={styles.countText}>{detail.nearbyAttractions.length}</Text>
            </View>
            {detail.nearbyAttractions.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.title}>No published places yet</Text>
                <Text style={styles.bodyText}>
                  Hopstay’s verified destination records will appear here when available.
                </Text>
              </View>
            ) : (
              detail.nearbyAttractions.map((place) => (
                <AttractionCard key={place.id} place={place} />
              ))
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              {inventoryMode === "stays" ? "Stays in this area" : inventoryMode === "cars" ? "Cars in this area" : "Scooties in this area"}
            </Text>
            {inventoryLoading ? (
              <View style={styles.inlineState}>
                <ActivityIndicator color={stitchColors.primary} />
                <Text style={styles.bodyText}>Loading current listings...</Text>
              </View>
            ) : inventoryError ? (
              <View style={styles.emptyCard}>
                <Text style={styles.bodyText}>Couldn’t load current listings.</Text>
                <Pressable style={styles.retryButton} onPress={() => setInventoryRetry((retry) => retry + 1)}>
                  <Text style={styles.retryText}>Retry</Text>
                </Pressable>
              </View>
            ) : (
              <>
                {inventoryMode === "stays" ? stays.map((stay) => (
                  <Pressable
                    key={stay.id}
                    style={styles.stayCard}
                    onPress={() => navigate("StayDetail", {
                      slug: stay.slug,
                      checkInDate,
                      checkOutDate,
                      guestsCount,
                    })}
                    accessibilityRole="button"
                    accessibilityLabel={`View stay ${stay.title}`}
                  >
                    <StitchReferenceImage kind="villa" imageUri={stay.imageUrl} style={styles.stayImage} illustrative={!stay.imageUrl} />
                    <View style={styles.stayCopy}>
                      <Text style={styles.placeName} numberOfLines={1}>{stay.title}</Text>
                      <Text style={styles.bodyText} numberOfLines={1}>{stay.locationLabel}</Text>
                      <Text style={styles.priceText}>{formatPaiseToInr(stay.basePricePaise)} / night</Text>
                    </View>
                  </Pressable>
                )) : null}
                {inventoryMode !== "stays" ? vehicles
                  .filter((vehicle) =>
                    inventoryMode === "cars"
                      ? vehicle.vehicleType.toUpperCase().includes("CAR")
                      : !vehicle.vehicleType.toUpperCase().includes("CAR")
                  )
                  .map((vehicle) => (
                  <Pressable
                    key={vehicle.id}
                    style={styles.stayCard}
                    onPress={() => navigate("RentalBooking", {
                      vehicle,
                      pickupDate: checkInDate,
                      returnDate: checkOutDate,
                    })}
                    accessibilityRole="button"
                    accessibilityLabel={`View rental ${vehicle.title}`}
                  >
                    <StitchReferenceImage
                      kind={vehicle.vehicleType.toUpperCase().includes("CAR") ? "car" : "scooter"}
                      imageUri={vehicle.imageUrl}
                      style={styles.stayImage}
                      illustrative={!vehicle.imageUrl}
                    />
                    <View style={styles.stayCopy}>
                      <Text style={styles.placeName} numberOfLines={1}>{vehicle.title}</Text>
                      <Text style={styles.bodyText} numberOfLines={1}>{vehicle.pickupHubLabel}</Text>
                      <Text style={styles.priceText}>{formatPaiseToInr(vehicle.dailyRatePaise)} / day</Text>
                    </View>
                  </Pressable>
                )) : null}
                {inventoryMode === "stays" ? !stays.length ? (
                  <View style={styles.emptyCard}>
                    <Text style={styles.title}>No current listings here yet</Text>
                    <Text style={styles.bodyText}>Try Explore to see all available Hopstay listings.</Text>
                    <Pressable style={styles.retryButton} onPress={() => selectTab("explore")}>
                      <Text style={styles.retryText}>Explore listings</Text>
                    </Pressable>
                  </View>
                ) : null : !vehicles.some((vehicle) =>
                  inventoryMode === "cars"
                    ? vehicle.vehicleType.toUpperCase().includes("CAR")
                    : !vehicle.vehicleType.toUpperCase().includes("CAR")
                ) ? (
                  <View style={styles.emptyCard}>
                    <Text style={styles.title}>No current rentals here yet</Text>
                    <Text style={styles.bodyText}>Approved rentals will appear when listed in this area.</Text>
                  </View>
                ) : null}
              </>
            )}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

function AttractionCard({ place }: { place: AttractionItem }) {
  const isWaterfall = `${place.name} ${place.category}`.toLowerCase().includes("fall");
  return (
    <View style={styles.placeCard}>
      {isWaterfall ? (
        <StitchReferenceImage kind="waterfall" style={styles.placeArtwork} illustrative />
      ) : (
        <View style={styles.placeArtwork}>
          <MaterialIcons name="place" size={28} color={stitchColors.primaryAccessible} />
        </View>
      )}
      <View style={styles.placeContent}>
        <Text style={styles.placeCategory}>{place.category}</Text>
        <Text style={styles.placeName}>{place.name}</Text>
        <Text style={styles.bodyText}>{place.description}</Text>
        {place.famousFor ? (
          <Text style={styles.placeNote}>Known for: {place.famousFor}</Text>
        ) : null}
        {place.entryFeePaise > 0 ? (
          <Text style={styles.priceText}>Entry fee: {formatPaiseToInr(place.entryFeePaise)}</Text>
        ) : null}
      </View>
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
  iconButton: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: stitchRadii.full,
    backgroundColor: stitchColors.surfaceContainerLow,
  },
  headerTitle: { ...stitchTypography.titleMd, color: stitchColors.onSurface, flex: 1, textAlign: "center" },
  headerActions: { flexDirection: "row", gap: 4 },
  content: { padding: stitchSpacing.gutterMd, gap: stitchSpacing.gutterMd, paddingBottom: 32 },
  fullState: { flex: 1, alignItems: "center", justifyContent: "center", padding: 28, gap: 14 },
  heroArtwork: {
    aspectRatio: 16 / 9,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: stitchRadii.md,
    backgroundColor: stitchColors.surfaceVariant,
    position: "relative",
  },
  destinationIntro: { gap: 8 },
  seasonBadge: {
    alignSelf: "flex-start",
    backgroundColor: stitchColors.surfaceContainerLowest,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: stitchRadii.full,
  },
  seasonText: { ...stitchTypography.labelMd, color: stitchColors.onSurface },
  headline: { ...stitchTypography.headlineLgMobile, color: stitchColors.onSurface },
  title: { ...stitchTypography.titleMd, color: stitchColors.onSurface },
  bodyText: { ...stitchTypography.bodyMd, color: stitchColors.onSurfaceVariant },
  retryButton: {
    minHeight: 48,
    minWidth: 120,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    backgroundColor: stitchColors.primary,
    borderRadius: stitchRadii.full,
  },
  retryText: { ...stitchTypography.labelLg, color: stitchColors.onPrimary },
  aiCallout: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 14,
    backgroundColor: stitchColors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: stitchColors.outlineVariant,
    borderRadius: stitchRadii.md,
  },
  aiCopy: { flex: 1, gap: 4 },
  aiButton: { minHeight: 44, justifyContent: "center", paddingHorizontal: 12 },
  aiButtonText: { ...stitchTypography.labelMd, color: stitchColors.primaryAccessible },
  destinationModes: { flexDirection: "row", gap: 8 },
  destinationMode: { minHeight: 40, flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5, borderWidth: 1, borderColor: stitchColors.outlineVariant, borderRadius: stitchRadii.full, backgroundColor: stitchColors.surfaceContainerLowest },
  destinationModeActive: { backgroundColor: stitchColors.primaryAccessible, borderColor: stitchColors.primaryAccessible },
  destinationModeText: { ...stitchTypography.labelMd, color: stitchColors.onSurface },
  destinationModeActiveText: { ...stitchTypography.labelMd, color: stitchColors.onPrimary },
  section: { gap: 12 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitle: { ...stitchTypography.headlineSm, color: stitchColors.onSurface },
  countText: { ...stitchTypography.monoSm, color: stitchColors.onSurfaceVariant },
  emptyCard: { padding: 18, gap: 8, backgroundColor: stitchColors.surfaceContainerLowest, borderRadius: stitchRadii.md, borderWidth: 1, borderColor: stitchColors.outlineVariant },
  placeCard: {
    overflow: "hidden",
    backgroundColor: stitchColors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: stitchColors.outlineVariant,
    borderRadius: stitchRadii.md,
  },
  placeArtwork: {
    aspectRatio: 4 / 3,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: stitchColors.surfaceContainer,
  },
  placeContent: { padding: 14, gap: 6 },
  placeCategory: { ...stitchTypography.labelSm, color: stitchColors.primaryAccessible, textTransform: "uppercase" },
  placeName: { ...stitchTypography.titleMd, color: stitchColors.onSurface },
  placeNote: { ...stitchTypography.bodySm, color: stitchColors.onSurfaceVariant },
  priceText: { ...stitchTypography.monoMd, color: stitchColors.onSurface },
  inlineState: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 10 },
  stayCard: { flexDirection: "row", minHeight: 100, overflow: "hidden", borderWidth: 1, borderColor: stitchColors.outlineVariant, borderRadius: stitchRadii.md, backgroundColor: stitchColors.surfaceContainerLowest },
  stayImage: { width: 110 },
  stayCopy: { flex: 1, justifyContent: "center", gap: 5, padding: 12 },
});

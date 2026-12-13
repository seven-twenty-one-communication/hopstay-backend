import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { BookingResponse, marketplaceApi } from "../api/marketplace";
import { formatPaiseToInr } from "../api/location";
import { StitchReferenceImage } from "../components/StitchReferenceImage";
import { stitchColors, stitchRadii, stitchSpacing, stitchTypography } from "../theme/stitch";
import { useAppNavigation } from "./TabsShell";

type TripFilter = "upcoming" | "past";

function todayInIndia(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

function formatTripDate(value: string): string {
  const date = new Date(`${value.slice(0, 10)}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function TripsScreen({
  accessToken,
  onRequireAuth,
}: {
  accessToken: string | null;
  onRequireAuth: () => void;
}) {
  const { selectTab } = useAppNavigation();
  const [filter, setFilter] = useState<TripFilter>("upcoming");
  const [trips, setTrips] = useState<BookingResponse[]>([]);
  const [loading, setLoading] = useState(Boolean(accessToken));
  const [error, setError] = useState(false);

  async function loadTrips() {
    if (!accessToken) {
      setTrips([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(false);
    try {
      setTrips(await marketplaceApi.listTrips(accessToken));
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadTrips();
  }, [accessToken]);

  const filteredTrips = trips.filter((trip) => {
    const isUpcoming = trip.checkOutDate >= todayInIndia() && trip.status !== "CANCELLED";
    return filter === "upcoming" ? isUpcoming : !isUpcoming;
  });

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <Text style={styles.headline}>Your trips</Text>
        <Pressable
          style={styles.askButton}
          onPress={() => selectTab("askme")}
          accessibilityRole="button"
          accessibilityLabel="Ask Me for trip help"
        >
          <MaterialIcons name="auto-awesome" size={17} color={stitchColors.onPrimary} />
          <Text style={styles.askText}>Ask Me</Text>
        </Pressable>
      </View>

      <View style={styles.filterRail}>
        {(["upcoming", "past"] as TripFilter[]).map((value) => {
          const active = filter === value;
          return (
            <Pressable
              key={value}
              onPress={() => setFilter(value)}
              style={[styles.filterButton, active && styles.filterButtonActive]}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.filterText, active && styles.filterTextActive]}>
                {value === "upcoming" ? "Upcoming" : "Past & cancelled"}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {!accessToken ? (
        <View style={styles.state}>
          <MaterialIcons name="luggage" size={36} color={stitchColors.primaryAccessible} />
          <Text style={styles.stateTitle}>Sign in to see your trips</Text>
          <Text style={styles.bodyText}>Your bookings will appear here after you sign in.</Text>
          <Pressable style={styles.primaryButton} onPress={onRequireAuth}>
            <Text style={styles.primaryText}>Sign in</Text>
          </Pressable>
        </View>
      ) : loading ? (
        <View style={styles.state}>
          <ActivityIndicator size="large" color={stitchColors.primary} />
          <Text style={styles.bodyText}>Loading your trips...</Text>
        </View>
      ) : error ? (
        <View style={styles.state}>
          <MaterialIcons name="cloud-off" size={34} color={stitchColors.error} />
          <Text style={styles.stateTitle}>We couldn’t load your trips</Text>
          <Text style={styles.bodyText}>Check your connection and try again.</Text>
          <Pressable style={styles.primaryButton} onPress={() => void loadTrips()}>
            <Text style={styles.primaryText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={filteredTrips}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => <TripCard trip={item} />}
          ListEmptyComponent={
            <View style={styles.state}>
              <MaterialIcons name="luggage" size={36} color={stitchColors.primaryAccessible} />
              <Text style={styles.stateTitle}>
                {filter === "upcoming" ? "No upcoming trips" : "No past trips"}
              </Text>
              <Text style={styles.bodyText}>
                Confirmed Hopstay bookings and pending payment holds will show here.
              </Text>
              <Pressable style={styles.primaryButton} onPress={() => selectTab("explore")}>
                <Text style={styles.primaryText}>Explore Hopstay</Text>
              </Pressable>
            </View>
          }
        />
      )}
    </View>
  );
}

function TripCard({ trip }: { trip: BookingResponse }) {
  const isConfirmed = trip.status === "CONFIRMED";
  return (
    <View style={styles.tripCard}>
      <View style={styles.tripHeader}>
        <View style={[styles.statusBadge, isConfirmed ? styles.confirmedBadge : styles.pendingBadge]}>
          <MaterialIcons
            name={isConfirmed ? "verified" : "schedule"}
            size={14}
            color={isConfirmed ? "#16603E" : "#8A5200"}
          />
          <Text style={[styles.statusText, isConfirmed ? styles.confirmedText : styles.pendingText]}>
            {isConfirmed ? "Confirmed" : trip.status.replaceAll("_", " ")}
          </Text>
        </View>
        <Text style={styles.reference}>{trip.bookingRef}</Text>
      </View>
      <View style={styles.tripSummary}>
        <StitchReferenceImage kind="villa" style={styles.tripArtwork} illustrative />
        <View style={styles.tripCopy}>
          <Text style={styles.tripTitle}>{trip.propertyTitle}</Text>
          <Text style={styles.bodyText}>{trip.locationLabel}</Text>
          <Text style={styles.bodyText}>
            {formatTripDate(trip.checkInDate)} – {formatTripDate(trip.checkOutDate)}
          </Text>
        </View>
      </View>
      <View style={styles.divider} />
      <View style={styles.tripFooter}>
        <View>
          <Text style={styles.bodyText}>{trip.nights} nights · {trip.guestsCount} guests</Text>
          <Text style={styles.price}>{formatPaiseToInr(trip.totalAmountPaise)}</Text>
        </View>
        {!isConfirmed ? <Text style={styles.pendingNote}>Not a confirmed booking</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: stitchColors.surface },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: stitchSpacing.gutterMd, borderBottomWidth: 1, borderBottomColor: stitchColors.outlineVariant },
  headline: { ...stitchTypography.headlineLgMobile, color: stitchColors.onSurface },
  askButton: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, borderRadius: stitchRadii.full, backgroundColor: stitchColors.primary },
  askText: { ...stitchTypography.labelMd, color: stitchColors.onPrimary },
  filterRail: { flexDirection: "row", gap: 8, padding: 16 },
  filterButton: { minHeight: 44, flex: 1, alignItems: "center", justifyContent: "center", borderRadius: stitchRadii.full, backgroundColor: stitchColors.surfaceContainer },
  filterButtonActive: { backgroundColor: stitchColors.ink },
  filterText: { ...stitchTypography.labelMd, color: stitchColors.onSurfaceVariant },
  filterTextActive: { color: stitchColors.surface },
  list: { paddingHorizontal: 16, paddingBottom: 24, gap: 12 },
  state: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, padding: 28 },
  stateTitle: { ...stitchTypography.headlineSm, color: stitchColors.onSurface, textAlign: "center" },
  bodyText: { ...stitchTypography.bodySm, color: stitchColors.onSurfaceVariant },
  primaryButton: { minHeight: 48, justifyContent: "center", alignItems: "center", marginTop: 6, paddingHorizontal: 24, borderRadius: stitchRadii.full, backgroundColor: stitchColors.primary },
  primaryText: { ...stitchTypography.labelLg, color: stitchColors.onPrimary },
  tripCard: { padding: 16, gap: 14, borderRadius: stitchRadii.md, borderWidth: 1, borderColor: stitchColors.outlineVariant, backgroundColor: stitchColors.surfaceContainerLowest },
  tripHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 },
  statusBadge: { minHeight: 30, flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, borderRadius: stitchRadii.full },
  confirmedBadge: { backgroundColor: "#E8F5EE" },
  pendingBadge: { backgroundColor: "#FFF5E5" },
  statusText: { ...stitchTypography.labelSm, textTransform: "capitalize" },
  confirmedText: { color: "#16603E" },
  pendingText: { color: "#8A5200" },
  reference: { ...stitchTypography.monoSm, color: stitchColors.onSurfaceVariant },
  tripSummary: { flexDirection: "row", gap: 12 },
  tripArtwork: { width: 76, height: 76, alignItems: "center", justifyContent: "center", borderRadius: stitchRadii.default, backgroundColor: stitchColors.surfaceContainer },
  tripCopy: { flex: 1, gap: 4 },
  tripTitle: { ...stitchTypography.titleMd, color: stitchColors.onSurface },
  divider: { height: 1, backgroundColor: stitchColors.outlineVariant },
  tripFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 },
  price: { ...stitchTypography.monoMd, color: stitchColors.onSurface, marginTop: 4 },
  pendingNote: { ...stitchTypography.labelSm, color: "#8A5200", flexShrink: 1 },
});

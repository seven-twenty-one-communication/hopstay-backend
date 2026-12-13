import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { BookingResponse, marketplaceApi, StaySummary } from "../api/marketplace";
import { formatPaiseToInr } from "../api/location";
import { StitchReferenceImage } from "../components/StitchReferenceImage";
import { stitchColors, stitchRadii, stitchSpacing, stitchTypography } from "../theme/stitch";
import { useAppNavigation } from "./TabsShell";

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function todayInIndia(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

export function CheckoutScreen({
  stay,
  checkInDate,
  checkOutDate,
  guestsCount,
  accessToken,
  onRequireAuth,
}: {
  stay?: StaySummary;
  checkInDate?: string;
  checkOutDate?: string;
  guestsCount?: number;
  accessToken: string | null;
  onRequireAuth: () => void;
}) {
  const { goBack, selectTab } = useAppNavigation();
  const [checkIn, setCheckIn] = useState(checkInDate ?? "");
  const [checkOut, setCheckOut] = useState(checkOutDate ?? "");
  const [guests, setGuests] = useState(String(guestsCount ?? 1));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [booking, setBooking] = useState<BookingResponse | null>(null);

  async function createReservation() {
    if (!stay) {
      setError("Stay details are unavailable. Return to Explore and select a verified stay.");
      return;
    }
    if (!accessToken) {
      onRequireAuth();
      return;
    }
    const guestCount = Number(guests);
    if (!isValidDate(checkIn) || !isValidDate(checkOut)) {
      setError("Enter check-in and check-out dates in YYYY-MM-DD format.");
      return;
    }
    if (checkIn < todayInIndia()) {
      setError("Check-in date cannot be in the past.");
      return;
    }
    if (checkOut <= checkIn) {
      setError("Check-out must be after check-in.");
      return;
    }
    if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > stay.maxGuests) {
      setError(`Enter between 1 and ${stay.maxGuests} guests.`);
      return;
    }

    setLoading(true);
    setError(null);
    setBooking(null);
    try {
      const result = await marketplaceApi.createStayBooking(
        {
          propertyId: stay.id,
          checkInDate: checkIn,
          checkOutDate: checkOut,
          guestsCount: guestCount,
        },
        accessToken
      );
      setBooking(result);
    } catch {
      setError("We couldn’t create this reservation. Please check the dates and try again.");
    } finally {
      setLoading(false);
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
        <Text style={styles.headerTitle}>Review your stay</Text>
        <View style={styles.iconButton}>
          <MaterialIcons name="lock-outline" size={20} color={stitchColors.onSurfaceVariant} />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.headline}>Review & request</Text>
        {stay ? (
          <View style={styles.summaryCard}>
            <StitchReferenceImage kind="villa" imageUri={stay.imageUrl} style={styles.artwork} illustrative={!stay.imageUrl} />
            <View style={styles.summaryCopy}>
              <Text style={styles.title}>{stay.title}</Text>
              <Text style={styles.bodyText}>{stay.locationLabel}</Text>
              <Text style={styles.price}>{formatPaiseToInr(stay.basePricePaise)} / night</Text>
            </View>
          </View>
        ) : (
          <View style={styles.stateCard}>
            <Text style={styles.bodyText}>No stay selected. Go back and choose a listing from Explore.</Text>
          </View>
        )}

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Your schedule</Text>
          <Text style={styles.label}>Check-in date</Text>
          <TextInput
            value={checkIn}
            onChangeText={setCheckIn}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={stitchColors.onSurfaceVariant}
            style={styles.input}
            keyboardType="numbers-and-punctuation"
            accessibilityLabel="Check-in date in year month day format"
          />
          <Text style={styles.label}>Check-out date</Text>
          <TextInput
            value={checkOut}
            onChangeText={setCheckOut}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={stitchColors.onSurfaceVariant}
            style={styles.input}
            keyboardType="numbers-and-punctuation"
            accessibilityLabel="Check-out date in year month day format"
          />
          <Text style={styles.label}>Guests (maximum {stay?.maxGuests ?? "—"})</Text>
          <TextInput
            value={guests}
            onChangeText={(text) => setGuests(text.replace(/\D/g, ""))}
            style={styles.input}
            keyboardType="number-pad"
            accessibilityLabel="Number of guests"
          />
        </View>

        {booking ? (
          <View style={styles.bookingState}>
            <MaterialIcons
              name={booking.status === "CONFIRMED" ? "verified" : "schedule"}
              size={22}
              color={booking.status === "CONFIRMED" ? "#1E7E52" : "#8A5200"}
            />
            <View style={styles.bookingCopy}>
              <Text style={styles.title}>
                {booking.status === "CONFIRMED"
                  ? "Booking confirmed"
                  : `Reservation status: ${booking.status.replaceAll("_", " ")}`}
              </Text>
              <Text style={styles.bodyText}>
                {booking.status === "CONFIRMED"
                  ? `Hopstay confirmed ${booking.bookingRef}.`
                  : `Reservation ${booking.bookingRef} is not confirmed. Payment must be verified by Hopstay.`}
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.priceCard}>
            <Text style={styles.sectionTitle}>Price details</Text>
            <PriceRow label="Nightly rate" value={formatPaiseToInr(stay?.basePricePaise ?? 0)} />
            <Text style={styles.bodyText}>
              Taxes, fees and total are calculated by Hopstay after dates are checked.
            </Text>
          </View>
        )}

        {booking ? (
          <View style={styles.priceCard}>
            <Text style={styles.sectionTitle}>Hopstay price breakdown</Text>
            <PriceRow label={`Stay · ${booking.nights} nights`} value={formatPaiseToInr(booking.baseAmountPaise)} />
            <PriceRow label="Cleaning fee" value={formatPaiseToInr(booking.cleaningFeePaise)} />
            <PriceRow label="Service fee" value={formatPaiseToInr(booking.serviceFeePaise)} />
            <PriceRow label="GST" value={formatPaiseToInr(booking.gstPaise)} />
            <View style={styles.totalRow}>
              <Text style={styles.title}>Total</Text>
              <Text style={styles.price}>{formatPaiseToInr(booking.totalAmountPaise)}</Text>
            </View>
          </View>
        ) : null}
        {booking ? (
          <Pressable
            style={styles.tripsButton}
            onPress={() => selectTab("trips")}
            accessibilityRole="button"
            accessibilityLabel="View trips"
          >
            <Text style={styles.tripsButtonText}>View trips</Text>
          </Pressable>
        ) : null}

        {error ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}
      </ScrollView>

      {!booking ? (
        <View style={styles.bottomBar}>
          <View style={styles.footerCopy}>
            <Text style={styles.price}>
              {stay ? formatPaiseToInr(stay.basePricePaise) : "—"}
            </Text>
            <Text style={styles.bodyText}>per night · final total from Hopstay</Text>
          </View>
          <Pressable
            onPress={() => void createReservation()}
            disabled={loading || !stay}
            style={[styles.primaryButton, (loading || !stay) && styles.disabledButton]}
            accessibilityRole="button"
            accessibilityLabel="Create reservation request"
            accessibilityState={{ disabled: loading || !stay, busy: loading }}
          >
            {loading ? (
              <ActivityIndicator color={stitchColors.onPrimary} />
            ) : (
              <Text style={styles.primaryButtonText}>Request reservation</Text>
            )}
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

function PriceRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.priceRow}>
      <Text style={styles.bodyText}>{label}</Text>
      <Text style={styles.price}>{value}</Text>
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
  headerTitle: { ...stitchTypography.titleMd, color: stitchColors.onSurface },
  content: { padding: stitchSpacing.gutterMd, gap: 16, paddingBottom: 120 },
  headline: { ...stitchTypography.headlineLgMobile, color: stitchColors.onSurface },
  summaryCard: {
    flexDirection: "row",
    gap: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: stitchColors.outlineVariant,
    borderRadius: stitchRadii.md,
    backgroundColor: stitchColors.surfaceContainerLowest,
  },
  artwork: { width: 80, height: 80, borderRadius: stitchRadii.default, alignItems: "center", justifyContent: "center", backgroundColor: stitchColors.surfaceContainer },
  summaryCopy: { flex: 1, justifyContent: "center", gap: 4 },
  title: { ...stitchTypography.titleMd, color: stitchColors.onSurface },
  bodyText: { ...stitchTypography.bodySm, color: stitchColors.onSurfaceVariant },
  price: { ...stitchTypography.monoMd, color: stitchColors.onSurface, fontVariant: ["tabular-nums"] },
  sectionCard: { padding: 16, gap: 10, borderWidth: 1, borderColor: stitchColors.outlineVariant, borderRadius: stitchRadii.md, backgroundColor: stitchColors.surfaceContainerLowest },
  sectionTitle: { ...stitchTypography.headlineSm, color: stitchColors.onSurface },
  label: { ...stitchTypography.labelMd, color: stitchColors.onSurface },
  input: { minHeight: 48, paddingHorizontal: 14, borderRadius: stitchRadii.default, borderWidth: 1, borderColor: stitchColors.outlineVariant, backgroundColor: stitchColors.surfaceContainerLowest, color: stitchColors.onSurface, fontFamily: "HankenGrotesk-Regular", fontSize: 16 },
  priceCard: { padding: 16, gap: 12, borderWidth: 1, borderColor: stitchColors.outlineVariant, borderRadius: stitchRadii.md, backgroundColor: stitchColors.surfaceContainerLowest },
  priceRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderTopWidth: 1, borderTopColor: stitchColors.outlineVariant, paddingTop: 12 },
  bookingState: { flexDirection: "row", gap: 12, padding: 16, borderRadius: stitchRadii.md, backgroundColor: stitchColors.surfaceContainerLow },
  bookingCopy: { flex: 1, gap: 5 },
  stateCard: { padding: 16, borderRadius: stitchRadii.md, backgroundColor: stitchColors.surfaceContainerLow },
  errorCard: { padding: 12, borderRadius: stitchRadii.default, backgroundColor: stitchColors.errorContainer },
  errorText: { ...stitchTypography.bodySm, color: stitchColors.error },
  bottomBar: { minHeight: 78, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: stitchColors.surfaceContainerLowest, borderTopWidth: 1, borderTopColor: stitchColors.outlineVariant },
  footerCopy: { flex: 1, gap: 3 },
  primaryButton: { minHeight: 48, justifyContent: "center", alignItems: "center", paddingHorizontal: 18, borderRadius: stitchRadii.full, backgroundColor: stitchColors.primary },
  primaryButtonText: { ...stitchTypography.labelLg, color: stitchColors.onPrimary },
  tripsButton: { minHeight: 48, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: stitchColors.primaryAccessible, borderRadius: stitchRadii.full },
  tripsButtonText: { ...stitchTypography.labelLg, color: stitchColors.primaryAccessible },
  disabledButton: { opacity: 0.55 },
});

import React, { useEffect, useState } from "react";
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
import { marketplaceApi, VehicleEnquiryResponse, VehicleSummary } from "../api/marketplace";
import { formatPaiseToInr } from "../api/location";
import { StitchReferenceImage } from "../components/StitchReferenceImage";
import { stitchColors, stitchRadii, stitchSpacing, stitchTypography } from "../theme/stitch";
import { useAppNavigation } from "./TabsShell";

type VehicleType = "scooters" | "cars";

function isValidPickupDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value && value >= today;
}

export function RentalBookingScreen({
  vehicle: initialVehicle,
  pickupDate: initialPickupDate,
  returnDate: initialReturnDate,
  accessToken,
  onRequireAuth,
}: {
  vehicle?: VehicleSummary;
  pickupDate?: string;
  returnDate?: string;
  accessToken: string | null;
  onRequireAuth: () => void;
}) {
  const { goBack } = useAppNavigation();
  const [type, setType] = useState<VehicleType>(
    initialVehicle?.vehicleType.toUpperCase().includes("CAR") ? "cars" : "scooters"
  );
  const [vehicles, setVehicles] = useState<VehicleSummary[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleSummary | null>(initialVehicle ?? null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [pickupDate, setPickupDate] = useState(initialPickupDate ?? "");
  const [days, setDays] = useState(() => {
    if (!initialPickupDate || !initialReturnDate) return "1";
    const difference = Date.parse(`${initialReturnDate}T00:00:00Z`) - Date.parse(`${initialPickupDate}T00:00:00Z`);
    const duration = Math.ceil(difference / 86400000);
    return Number.isFinite(duration) && duration > 0 ? String(duration) : "1";
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [enquiry, setEnquiry] = useState<VehicleEnquiryResponse | null>(null);

  useEffect(() => {
    let active = true;
    async function loadVehicles() {
      setLoading(true);
      setError(false);
      try {
        const result = await marketplaceApi.listVehicles(type === "scooters" ? "SCOOTER" : "CAR");
        if (active) {
          setVehicles(result);
          setSelectedVehicle((current) =>
            current && result.some((item) => item.id === current.id) ? current : result[0] ?? null
          );
        }
      } catch {
        if (active) {
          setVehicles([]);
          setError(true);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadVehicles();
    return () => {
      active = false;
    };
  }, [type, retry]);

  async function submitEnquiry() {
    if (!selectedVehicle) {
      setSubmitError("Choose a Hopstay-listed vehicle first.");
      return;
    }
    if (!accessToken) {
      onRequireAuth();
      return;
    }
    const dayCount = Number(days);
    if (!isValidPickupDate(pickupDate)) {
      setSubmitError("Enter a valid pickup date from today onward (YYYY-MM-DD).");
      return;
    }
    if (!Number.isInteger(dayCount) || dayCount < 1 || dayCount > 30) {
      setSubmitError("Rental duration must be between 1 and 30 days.");
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      setEnquiry(await marketplaceApi.enquireVehicle(
        selectedVehicle.id,
        { pickupDate, daysCount: dayCount },
        accessToken
      ));
    } catch {
      setSubmitError("We couldn’t send this rental enquiry. Please try again.");
    } finally {
      setSubmitting(false);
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
        <Text style={styles.headerTitle}>Local rentals</Text>
        <View style={styles.iconButton}>
          <MaterialIcons name="two-wheeler" size={20} color={stitchColors.onSurfaceVariant} />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.headline}>Find a local rental</Text>
        <Text style={styles.bodyText}>Rental availability and terms are confirmed by the listed vendor.</Text>

        <View style={styles.typeSwitch}>
          {(["scooters", "cars"] as VehicleType[]).map((value) => {
            const active = type === value;
            return (
              <Pressable
                key={value}
                style={[styles.typeTab, active && styles.typeTabActive]}
                onPress={() => {
                  setType(value);
                  setEnquiry(null);
                }}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
              >
                <MaterialIcons
                  name={value === "scooters" ? "two-wheeler" : "directions-car"}
                  size={18}
                  color={active ? stitchColors.onPrimary : stitchColors.onSurfaceVariant}
                />
                <Text style={[styles.typeText, active && styles.typeTextActive]}>
                  {value === "scooters" ? "Scooters" : "Cars"}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {loading ? (
          <View style={styles.stateCard}>
            <ActivityIndicator color={stitchColors.primary} />
            <Text style={styles.bodyText}>Loading Hopstay rentals...</Text>
          </View>
        ) : error ? (
          <Pressable onPress={() => setRetry((count) => count + 1)} style={styles.stateCard}>
            <Text style={styles.errorText}>Couldn’t load rentals. Tap to retry.</Text>
          </Pressable>
        ) : vehicles.length === 0 ? (
          <View style={styles.stateCard}>
            <MaterialIcons name="directions-car" size={30} color={stitchColors.primaryAccessible} />
            <Text style={styles.title}>No approved rentals found</Text>
            <Text style={styles.bodyText}>Approved commercial listings will appear here when available.</Text>
          </View>
        ) : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.vehicleRail}>
              {vehicles.map((item) => {
                const active = selectedVehicle?.id === item.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => {
                      setSelectedVehicle(item);
                      setEnquiry(null);
                    }}
                    style={[styles.vehicleChoice, active && styles.vehicleChoiceActive]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <MaterialIcons
                      name={type === "scooters" ? "two-wheeler" : "directions-car"}
                      size={22}
                      color={stitchColors.primaryAccessible}
                    />
                    <Text style={styles.vehicleChoiceText} numberOfLines={2}>{item.title}</Text>
                    <Text style={styles.vehicleChoicePrice}>{formatPaiseToInr(item.dailyRatePaise)} / day</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {selectedVehicle ? (
              <>
                <View style={styles.vehicleCard}>
                  <StitchReferenceImage
                    kind={type === "scooters" ? "scooter" : "car"}
                    imageUri={selectedVehicle.imageUrl}
                    style={styles.vehicleArtwork}
                    illustrative={!selectedVehicle.imageUrl}
                  />
                  <View style={styles.vehicleInfo}>
                    {selectedVehicle.commercialPlate ? (
                      <View style={styles.verifiedBadge}>
                        <MaterialIcons name="verified" size={15} color={stitchColors.onSecondaryContainer} />
                        <Text style={styles.verifiedText}>Commercial plate verified</Text>
                      </View>
                    ) : null}
                    <Text style={styles.title}>{selectedVehicle.title}</Text>
                    <Text style={styles.bodyText}>{selectedVehicle.pickupHubLabel}</Text>
                    {selectedVehicle.helmetsIncluded > 0 ? (
                      <Text style={styles.bodyText}>{selectedVehicle.helmetsIncluded} helmets included</Text>
                    ) : null}
                    <Text style={styles.price}>{formatPaiseToInr(selectedVehicle.dailyRatePaise)} / day</Text>
                    {selectedVehicle.securityDepositPaise > 0 ? (
                      <Text style={styles.bodyText}>
                        Security deposit: {formatPaiseToInr(selectedVehicle.securityDepositPaise)}
                      </Text>
                    ) : null}
                  </View>
                </View>

                <View style={styles.sectionCard}>
                  <Text style={styles.sectionTitle}>Pickup & schedule</Text>
                  <Text style={styles.label}>Pickup date</Text>
                  <TextInput
                    value={pickupDate}
                    onChangeText={setPickupDate}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={stitchColors.onSurfaceVariant}
                    style={styles.input}
                    accessibilityLabel="Pickup date in year month day format"
                  />
                  <Text style={styles.label}>Rental days (1–30)</Text>
                  <TextInput
                    value={days}
                    onChangeText={(text) => setDays(text.replace(/\D/g, ""))}
                    keyboardType="number-pad"
                    style={styles.input}
                    accessibilityLabel="Number of rental days"
                  />
                  <Text style={styles.bodyText}>
                    Pickup location: {selectedVehicle.pickupHubLabel}
                  </Text>
                </View>

                {enquiry ? (
                  <View style={styles.successCard}>
                    <MaterialIcons name="schedule" size={22} color={stitchColors.onSurface} />
                    <View style={styles.enquiryCopy}>
                      <Text style={styles.title}>Enquiry sent</Text>
                      <Text style={styles.bodyText}>
                        Request status: {enquiry.status}. This is not a confirmed rental booking.
                      </Text>
                    </View>
                  </View>
                ) : null}
              </>
            ) : null}
          </>
        )}

        {submitError ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{submitError}</Text>
          </View>
        ) : null}
      </ScrollView>

      {selectedVehicle && !loading && !error && !enquiry ? (
        <View style={styles.bottomBar}>
          <View style={styles.footerCopy}>
            <Text style={styles.price}>{formatPaiseToInr(selectedVehicle.dailyRatePaise)} / day</Text>
            <Text style={styles.bodyText}>Vendor confirms availability</Text>
          </View>
          <Pressable
            onPress={() => void submitEnquiry()}
            disabled={submitting}
            style={[styles.primaryButton, submitting && styles.disabledButton]}
            accessibilityRole="button"
            accessibilityLabel="Send rental enquiry"
            accessibilityState={{ disabled: submitting, busy: submitting }}
          >
            {submitting ? (
              <ActivityIndicator color={stitchColors.onPrimary} />
            ) : (
              <Text style={styles.primaryButtonText}>Send enquiry</Text>
            )}
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: stitchColors.surface },
  header: { minHeight: 56, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: stitchColors.outlineVariant, backgroundColor: stitchColors.surfaceContainerLowest },
  iconButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  headerTitle: { ...stitchTypography.titleMd, color: stitchColors.onSurface },
  content: { padding: stitchSpacing.gutterMd, gap: 16, paddingBottom: 112 },
  headline: { ...stitchTypography.headlineLgMobile, color: stitchColors.onSurface },
  bodyText: { ...stitchTypography.bodySm, color: stitchColors.onSurfaceVariant },
  typeSwitch: { flexDirection: "row", gap: 8, padding: 4, borderRadius: stitchRadii.full, backgroundColor: stitchColors.surfaceContainer },
  typeTab: { minHeight: 46, flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: stitchRadii.full },
  typeTabActive: { backgroundColor: stitchColors.primary },
  typeText: { ...stitchTypography.labelMd, color: stitchColors.onSurfaceVariant },
  typeTextActive: { color: stitchColors.onPrimary },
  vehicleRail: { gap: 10, paddingRight: 12 },
  vehicleChoice: { width: 178, minHeight: 112, padding: 12, gap: 6, borderWidth: 1, borderColor: stitchColors.outlineVariant, borderRadius: stitchRadii.md, backgroundColor: stitchColors.surfaceContainerLowest },
  vehicleChoiceActive: { borderColor: stitchColors.primary, backgroundColor: stitchColors.surfaceVariant },
  vehicleChoiceText: { ...stitchTypography.labelMd, color: stitchColors.onSurface },
  vehicleChoicePrice: { ...stitchTypography.monoSm, color: stitchColors.onSurface },
  vehicleCard: { overflow: "hidden", borderWidth: 1, borderColor: stitchColors.outlineVariant, borderRadius: stitchRadii.md, backgroundColor: stitchColors.surfaceContainerLowest },
  vehicleArtwork: { aspectRatio: 4 / 3, alignItems: "center", justifyContent: "center", backgroundColor: stitchColors.surfaceContainer },
  vehicleInfo: { padding: 16, gap: 8 },
  verifiedBadge: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, minHeight: 30, borderRadius: stitchRadii.full, backgroundColor: stitchColors.secondaryContainer },
  verifiedText: { ...stitchTypography.labelSm, color: stitchColors.onSecondaryContainer },
  title: { ...stitchTypography.titleMd, color: stitchColors.onSurface },
  price: { ...stitchTypography.monoMd, color: stitchColors.onSurface },
  sectionCard: { padding: 16, gap: 10, borderWidth: 1, borderColor: stitchColors.outlineVariant, borderRadius: stitchRadii.md, backgroundColor: stitchColors.surfaceContainerLowest },
  sectionTitle: { ...stitchTypography.headlineSm, color: stitchColors.onSurface },
  label: { ...stitchTypography.labelMd, color: stitchColors.onSurface },
  input: { minHeight: 48, paddingHorizontal: 14, borderRadius: stitchRadii.default, borderWidth: 1, borderColor: stitchColors.outlineVariant, backgroundColor: stitchColors.surfaceContainerLowest, color: stitchColors.onSurface, fontFamily: "HankenGrotesk-Regular", fontSize: 16 },
  stateCard: { minHeight: 150, alignItems: "center", justifyContent: "center", gap: 10, padding: 18, borderRadius: stitchRadii.md, borderWidth: 1, borderColor: stitchColors.outlineVariant, backgroundColor: stitchColors.surfaceContainerLowest },
  errorCard: { padding: 12, borderRadius: stitchRadii.default, backgroundColor: stitchColors.errorContainer },
  errorText: { ...stitchTypography.bodySm, color: stitchColors.error },
  successCard: { flexDirection: "row", gap: 10, padding: 16, borderRadius: stitchRadii.md, backgroundColor: stitchColors.surfaceContainerLow },
  enquiryCopy: { flex: 1, gap: 5 },
  bottomBar: { minHeight: 78, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, paddingHorizontal: 14, paddingVertical: 12, backgroundColor: stitchColors.surfaceContainerLowest, borderTopWidth: 1, borderTopColor: stitchColors.outlineVariant },
  footerCopy: { flex: 1, gap: 3 },
  primaryButton: { minHeight: 48, justifyContent: "center", alignItems: "center", paddingHorizontal: 22, borderRadius: stitchRadii.full, backgroundColor: stitchColors.primary },
  primaryButtonText: { ...stitchTypography.labelLg, color: stitchColors.onPrimary },
  disabledButton: { opacity: 0.6 },
});

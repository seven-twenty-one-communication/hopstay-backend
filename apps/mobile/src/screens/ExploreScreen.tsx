import React, { useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { colors, radii, spacing } from "@travellgo/design-tokens";
import {
  AutocompleteItem,
  formatPaiseToInr,
  MOBILE_DESTINATIONS,
  MOBILE_STAYS,
  mobileLocationApi,
  StayPreview,
} from "../api/location";
import { FreeMapAdapter } from "../components/FreeMapAdapter";
import { MOBILE_RIDES } from "../api/phase4";
import { MobileTripItem } from "./TripsScreen";

type Pillar = "stays" | "rides" | "explore";

const CATEGORIES = [
  "All Stays",
  "Heritage Havelis",
  "Beachfront",
  "Hill Retreats",
  "Couples Welcome",
] as const;

export function ExploreScreen({
  onBooked,
}: {
  onBooked?: (trip: MobileTripItem) => void;
}) {
  const [pillar, setPillar] = useState<Pillar>("stays");
  const [selectedCategory, setSelectedCategory] = useState<string>("All Stays");
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<AutocompleteItem[]>([]);
  const [showMap, setShowMap] = useState(false);
  const [activeMarkerId, setActiveMarkerId] = useState<string | null>(null);
  const [selectedStay, setSelectedStay] = useState<StayPreview | null>(null);
  const [nights, setNights] = useState(2);
  const [digiLockerVerified, setDigiLockerVerified] = useState(false);

  const filteredStays = useMemo(() => {
    return MOBILE_STAYS.filter((s) => {
      const catMatch =
        selectedCategory === "All Stays" ||
        s.category === selectedCategory ||
        s.trustBadge === selectedCategory;
      const q = query.trim().toLowerCase();
      const qMatch =
        !q ||
        s.title.toLowerCase().includes(q) ||
        s.locationLabel.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [selectedCategory, query]);

  async function handleQueryChange(text: string) {
    setQuery(text);
    if (!text.trim()) {
      setSuggestions([]);
      return;
    }
    const items = await mobileLocationApi.autocomplete(text);
    setSuggestions(items);
  }

  return (
    <View style={styles.root}>
      {/* Airbnb-style Search Pill */}
      <Pressable onPress={() => setSearchOpen(true)} style={styles.searchPill}>
        <Text style={styles.searchTitle}>
          {query.trim() ? query : "Where in India?"}
        </Text>
        <Text style={styles.searchSub}>
          Internal PostGIS Search · Zero Places API Cost
        </Text>
      </Pressable>

      {/* Tri-Pillar Switcher */}
      <View style={styles.pillarRow}>
        {(["stays", "rides", "explore"] as Pillar[]).map((p) => (
          <Pressable
            key={p}
            onPress={() => setPillar(p)}
            style={[styles.pillarBtn, pillar === p && styles.pillarBtnActive]}
          >
            <Text
              style={[
                styles.pillarText,
                pillar === p && styles.pillarTextActive,
              ]}
            >
              {p === "stays" ? "Stays" : p === "rides" ? "Rides" : "Explore"}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Category Rail */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.catRail}
      >
        {CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <Pressable
              key={cat}
              onPress={() => setSelectedCategory(cat)}
              style={[styles.catChip, active && styles.catChipActive]}
            >
              <Text
                style={[styles.catChipText, active && styles.catChipTextActive]}
              >
                {cat}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Map / List Toggle */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          {showMap ? "Map View" : `Curated Stays (${filteredStays.length})`}
        </Text>
        <Pressable
          onPress={() => setShowMap((v) => !v)}
          style={styles.mapToggleBtn}
        >
          <Text style={styles.mapToggleText}>
            {showMap ? "Show List" : "Show Map"}
          </Text>
        </Pressable>
      </View>

      {pillar === "rides" ? (
        <View style={styles.cardsList}>
          {MOBILE_RIDES.map((ride) => (
            <View key={ride.id} style={styles.stayCard}>
              <View style={styles.stayBody}>
                <View style={styles.stayTopRow}>
                  <Text style={styles.stayTitle}>{ride.title}</Text>
                  <Text style={styles.stayRating}>{ride.registrationPlate}</Text>
                </View>
                <Text style={styles.stayLoc}>{ride.pickupHubLabel}</Text>
                <Text style={styles.stayPrice}>
                  {formatPaiseToInr(ride.dailyRatePaise)}{" "}
                  <Text style={styles.stayPerNight}>/ day · 0% launch fee</Text>
                </Text>
              </View>
            </View>
          ))}
        </View>
      ) : showMap ? (
        <FreeMapAdapter
          markers={filteredStays.map((s) => ({
            id: s.id,
            title: s.title,
            subtitle: s.locationLabel,
            pricePaise: s.pricePerNightPaise,
            latitude: s.latitude,
            longitude: s.longitude,
          }))}
          activeId={activeMarkerId}
          onSelect={setActiveMarkerId}
        />
      ) : (
        <View style={styles.cardsList}>
          {/* Scapia-style Destination Quick Strip */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.destStrip}
          >
            {MOBILE_DESTINATIONS.map((dest) => (
              <Pressable
                key={dest.id}
                onPress={() => setQuery(dest.cityName)}
                style={styles.destCard}
              >
                <Text style={styles.destSeason}>{dest.bestSeason}</Text>
                <Text style={styles.destTitle}>{dest.name}</Text>
                <Text style={styles.destPrice}>
                  From {formatPaiseToInr(dest.startingPricePaise)}/night
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          {/* Airbnb-style Stay Cards */}
          {filteredStays.map((stay) => (
            <Pressable
              key={stay.id}
              onPress={() => setSelectedStay(stay)}
              style={styles.stayCard}
            >
              <View style={styles.stayPhotoPlaceholder}>
                <View style={styles.trustPill}>
                  <Text style={styles.trustText}>{stay.trustBadge}</Text>
                </View>
              </View>
              <View style={styles.stayBody}>
                <View style={styles.stayTopRow}>
                  <Text style={styles.stayTitle}>{stay.title}</Text>
                  <Text style={styles.stayRating}>
                    ★ {stay.rating.toFixed(2)}
                  </Text>
                </View>
                <Text style={styles.stayLoc}>{stay.locationLabel}</Text>
                <Text style={styles.stayPrice}>
                  {formatPaiseToInr(stay.pricePerNightPaise)}{" "}
                  <Text style={styles.stayPerNight}>/ night</Text>
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      )}

      {/* Zero-Cost Autocomplete Modal */}
      <Modal visible={searchOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Where in India?</Text>
              <Pressable onPress={() => setSearchOpen(false)}>
                <Text style={styles.modalClose}>Done</Text>
              </Pressable>
            </View>

            <TextInput
              autoFocus
              value={query}
              onChangeText={(t) => void handleQueryChange(t)}
              placeholder="Search Goa, Udaipur, Jaipur, Manali..."
              placeholderTextColor={colors.mutedText}
              style={styles.modalInput}
            />

            <ScrollView style={styles.suggestionsList}>
              {suggestions.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    setQuery(item.name);
                    setSearchOpen(false);
                  }}
                  style={styles.suggestionRow}
                >
                  <Text style={styles.suggestionName}>{item.name}</Text>
                  <Text style={styles.suggestionSub}>{item.subtitle}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Stay Detail & Reserve Sheet (Phase 3) */}
      <Modal visible={Boolean(selectedStay)} animationType="slide" transparent>
        {selectedStay ? (
          <View style={styles.modalBackdrop}>
            <View style={styles.modalSheet}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>{selectedStay.title}</Text>
                <Pressable onPress={() => setSelectedStay(null)}>
                  <Text style={styles.modalClose}>Close</Text>
                </Pressable>
              </View>

              <Text style={styles.suggestionSub}>
                {selectedStay.locationLabel} · ★ {selectedStay.rating.toFixed(2)} ·{" "}
                {selectedStay.trustBadge}
              </Text>

              <View style={[styles.stayCard, { marginTop: 14, padding: 14 }]}>
                <Text style={styles.stayTitle}>Select Nights</Text>
                <View style={{ flexDirection: "row", gap: 10, marginTop: 10 }}>
                  {[1, 2, 3, 5].map((n) => (
                    <Pressable
                      key={n}
                      onPress={() => setNights(n)}
                      style={[
                        styles.catChip,
                        nights === n && styles.catChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.catChipText,
                          nights === n && styles.catChipTextActive,
                        ]}
                      >
                        {n} Night{n > 1 ? "s" : ""}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <Text style={[styles.stayPrice, { marginTop: 14 }]}>
                  Total with GST (12%):{" "}
                  {formatPaiseToInr(
                    Math.round(selectedStay.pricePerNightPaise * nights * 1.12)
                  )}
                </Text>
              </View>

              <Pressable
                onPress={() => setDigiLockerVerified(true)}
                style={{
                  marginTop: 12,
                  borderRadius: radii.card,
                  borderWidth: 1,
                  borderColor: digiLockerVerified ? colors.success : colors.line,
                  backgroundColor: colors.surface,
                  padding: 12,
                  alignItems: "center",
                }}
              >
                <Text
                  style={{
                    color: digiLockerVerified ? colors.success : colors.ink,
                    fontSize: 12,
                    fontWeight: "700",
                  }}
                >
                  {digiLockerVerified
                    ? "✓ DigiLocker Verified (XXXXXXXX4321)"
                    : "Verify Govt ID via DigiLocker (Required to Book)"}
                </Text>
              </Pressable>

              <Pressable
                disabled={!digiLockerVerified}
                onPress={() => {
                  const total = Math.round(
                    selectedStay.pricePerNightPaise * nights * 1.12
                  );
                  const trip: MobileTripItem = {
                    id: `mob-bk-${Date.now()}`,
                    bookingRef: `TG-STAY-${Math.floor(1000 + Math.random() * 9000)}`,
                    propertyTitle: selectedStay.title,
                    locationLabel: selectedStay.locationLabel,
                    checkInDate: "2026-12-20",
                    checkOutDate: `2026-12-${20 + nights}`,
                    nights,
                    guestsCount: 2,
                    totalAmountPaise: total,
                    status: "CONFIRMED",
                  };
                  setSelectedStay(null);
                  setDigiLockerVerified(false);
                  onBooked?.(trip);
                }}
                style={{
                  marginTop: 14,
                  backgroundColor: digiLockerVerified ? colors.primary : colors.mutedText,
                  borderRadius: radii.pill,
                  paddingVertical: 14,
                  alignItems: "center",
                }}
              >
                <Text style={{ color: colors.surface, fontWeight: "700" }}>
                  {digiLockerVerified
                    ? "Reserve & Confirm Pass"
                    : "Verify DigiLocker First"}
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.sm },
  searchPill: {
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
  },
  searchTitle: { fontSize: 14, fontWeight: "700", color: colors.ink },
  searchSub: { fontSize: 11, color: colors.mutedText, marginTop: 2 },
  pillarRow: { flexDirection: "row", gap: spacing.sm },
  pillarBtn: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
    paddingVertical: 9,
    alignItems: "center",
  },
  pillarBtnActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  pillarText: { fontSize: 12, fontWeight: "600", color: colors.inkSoft },
  pillarTextActive: { color: colors.surface },
  catRail: { gap: 8, paddingVertical: 4 },
  catChip: {
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  catChipActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  catChipText: { fontSize: 12, fontWeight: "600", color: colors.inkSoft },
  catChipTextActive: { color: colors.surface },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: colors.ink },
  mapToggleBtn: {
    backgroundColor: colors.ink,
    borderRadius: radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  mapToggleText: { color: colors.surface, fontSize: 12, fontWeight: "700" },
  cardsList: { gap: spacing.md },
  destStrip: { gap: 10 },
  destCard: {
    width: 210,
    backgroundColor: colors.ink,
    borderRadius: radii.card,
    padding: spacing.md,
  },
  destSeason: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.terracottaSoft,
    textTransform: "uppercase",
  },
  destTitle: {
    marginTop: 6,
    fontSize: 14,
    fontWeight: "700",
    color: colors.surface,
  },
  destPrice: {
    marginTop: 10,
    fontSize: 12,
    fontWeight: "600",
    color: colors.line,
  },
  stayCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: "hidden",
  },
  stayPhotoPlaceholder: {
    height: 150,
    backgroundColor: colors.inkSoft,
    padding: 12,
    alignItems: "flex-start",
  },
  trustPill: {
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  trustText: { fontSize: 11, fontWeight: "700", color: colors.ink },
  stayBody: { padding: spacing.md },
  stayTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  stayTitle: { fontSize: 15, fontWeight: "700", color: colors.ink },
  stayRating: { fontSize: 12, fontWeight: "700", color: colors.ink },
  stayLoc: { fontSize: 12, color: colors.mutedText, marginTop: 2 },
  stayPrice: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: "700",
    color: colors.ink,
  },
  stayPerNight: { fontWeight: "400", color: colors.mutedText, fontSize: 12 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(25,56,47,0.45)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: colors.paper,
    borderTopLeftRadius: radii.pass,
    borderTopRightRadius: radii.pass,
    padding: spacing.lg,
    minHeight: "70%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  modalTitle: { fontSize: 18, fontWeight: "700", color: colors.ink },
  modalClose: { fontSize: 14, fontWeight: "700", color: colors.terracotta },
  modalInput: {
    backgroundColor: colors.surface,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: colors.ink,
  },
  suggestionsList: { marginTop: spacing.md },
  suggestionRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.muted,
  },
  suggestionName: { fontSize: 14, fontWeight: "700", color: colors.ink },
  suggestionSub: { fontSize: 12, color: colors.mutedText, marginTop: 2 },
});

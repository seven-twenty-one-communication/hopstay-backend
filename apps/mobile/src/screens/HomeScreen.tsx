import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { marketplaceApi, DestinationSummary, StaySummary, VehicleSummary } from "../api/marketplace";
import { AutocompleteItem, formatPaiseToInr, mobileLocationApi } from "../api/location";
import { StitchReferenceImage } from "../components/StitchReferenceImage";
import { stitchColors, stitchRadii, stitchSpacing, stitchTypography } from "../theme/stitch";
import { useAppNavigation } from "./TabsShell";

type BrowseMode = "stays" | "scooters" | "cars";
type SearchSection = "where" | "when" | "who";

function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function todayInIndia(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

function formatSearchDate(value: string): string {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }).format(date);
}

export function HomeScreen({
  accessToken,
}: {
  accessToken: string | null;
}) {
  const { navigate, selectTab } = useAppNavigation();
  const [mode, setMode] = useState<BrowseMode>("stays");
  const [destinations, setDestinations] = useState<DestinationSummary[]>([]);
  const [stays, setStays] = useState<StaySummary[]>([]);
  const [vehicles, setVehicles] = useState<VehicleSummary[]>([]);
  const [destinationsLoading, setDestinationsLoading] = useState(true);
  const [inventoryLoading, setInventoryLoading] = useState(true);
  const [destinationsError, setDestinationsError] = useState(false);
  const [inventoryError, setInventoryError] = useState(false);
  const [inventoryRetry, setInventoryRetry] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchSection, setSearchSection] = useState<SearchSection>("where");
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guestCount, setGuestCount] = useState(1);
  const [draftCheckIn, setDraftCheckIn] = useState("");
  const [draftCheckOut, setDraftCheckOut] = useState("");
  const [draftGuestCount, setDraftGuestCount] = useState(1);
  const [calendarError, setCalendarError] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [suggestions, setSuggestions] = useState<AutocompleteItem[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const searchRequestId = useRef(0);

  async function loadDestinations() {
    setDestinationsLoading(true);
    setDestinationsError(false);
    try {
      setDestinations(await marketplaceApi.listDestinations());
    } catch {
      setDestinationsError(true);
    } finally {
      setDestinationsLoading(false);
    }
  }

  useEffect(() => {
    void loadDestinations();
  }, []);

  useEffect(() => {
    let active = true;
    async function loadInventory() {
      setInventoryLoading(true);
      setInventoryError(false);
      try {
        if (mode === "stays") {
          const result = await marketplaceApi.listStays(appliedQuery);
          if (active) setStays(result);
        } else {
          const result = await marketplaceApi.listVehicles(
            mode === "scooters" ? "SCOOTER" : "CAR",
            appliedQuery
          );
          if (active) setVehicles(result);
        }
      } catch {
        if (active) setInventoryError(true);
      } finally {
        if (active) setInventoryLoading(false);
      }
    }
    void loadInventory();
    return () => {
      active = false;
    };
  }, [mode, inventoryRetry, appliedQuery]);

  function openSearch(section: SearchSection) {
    setQuery(appliedQuery);
    setDraftCheckIn(checkIn);
    setDraftCheckOut(checkOut);
    setDraftGuestCount(guestCount);
    setCalendarError(false);
    setSearchSection(section);
    setSearchOpen(true);
  }

  function chooseCalendarDate(date: Date) {
    const value = localDateKey(date);
    setCalendarError(false);
    if (!draftCheckIn || draftCheckOut) {
      setDraftCheckIn(value);
      setDraftCheckOut("");
    } else if (value > draftCheckIn) {
      setDraftCheckOut(value);
    } else {
      setDraftCheckIn(value);
      setDraftCheckOut("");
    }
  }

  function applySearch() {
    if (draftCheckIn && !draftCheckOut) {
      setCalendarError(true);
      setSearchSection("when");
      return;
    }
    setCheckIn(draftCheckIn);
    setCheckOut(draftCheckOut);
    setGuestCount(draftGuestCount);
    setAppliedQuery(query.trim());
    setSearchOpen(false);
  }

  async function handleSearchChange(value: string) {
    setQuery(value);
    setSearchError(false);
    const requestId = ++searchRequestId.current;
    if (!value.trim()) {
      setSuggestions([]);
      setSearchLoading(false);
      return;
    }
    setSearchLoading(true);
    try {
      const result = await mobileLocationApi.autocomplete(value);
      if (requestId === searchRequestId.current) setSuggestions(result);
    } catch {
      if (requestId === searchRequestId.current) {
        setSuggestions([]);
        setSearchError(true);
      }
    } finally {
      if (requestId === searchRequestId.current) setSearchLoading(false);
    }
  }

  const inventory = mode === "stays" ? stays : vehicles;
  const inventoryTitle =
    mode === "stays" ? "Verified stays" : mode === "scooters" ? "Scooters" : "Cars";

  return (
    <View style={styles.root}>
      <FlatList<StaySummary | VehicleSummary>
        data={inventory}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.headerContent}>
            <View style={styles.headerTop}>
              <View style={styles.brandRow}>
                <View style={styles.brandIcon} accessibilityLabel="Hopstay">
                  <Text style={styles.brandMark}>H</Text>
                </View>
                <View>
                  <Text style={styles.brandText}>Hopstay</Text>
                  <Text style={styles.brandTagline}>Stay. Explore. Ride. Discover.</Text>
                </View>
              </View>
              <Pressable
                style={styles.askMeButton}
                onPress={() => selectTab("askme")}
                accessibilityRole="button"
                accessibilityLabel="Open Ask Me"
              >
                <MaterialIcons name="auto-awesome" size={17} color={stitchColors.onTertiary} />
                <Text style={styles.askMeText}>Ask Me</Text>
              </Pressable>
            </View>

            <View style={styles.searchBox}>
              <View style={styles.searchMainRow}>
                <Pressable
                  style={styles.searchMain}
                  onPress={() => openSearch("where")}
                  accessibilityRole="button"
                  accessibilityLabel="Choose a destination"
                >
                  <MaterialIcons name="search" size={20} color={stitchColors.primaryAccessible} />
                  <Text style={styles.searchTitle} numberOfLines={1}>
                    {appliedQuery || "Where to?"}
                  </Text>
                </Pressable>
                <Pressable
                  style={styles.searchAction}
                  onPress={() => openSearch("where")}
                  accessibilityRole="button"
                  accessibilityLabel="Search Hopstay destinations"
                >
                  <Text style={styles.searchActionText}>Search</Text>
                </Pressable>
              </View>
              <View style={styles.searchMeta}>
                <Pressable
                  style={styles.searchMetaChip}
                  onPress={() => openSearch("when")}
                  accessibilityRole="button"
                  accessibilityLabel="Select check-in date"
                  hitSlop={6}
                >
                  <MaterialIcons name="calendar-today" size={14} color={stitchColors.onSurfaceVariant} />
                  <Text style={styles.searchMetaText}>
                    {formatSearchDate(checkIn) || (mode === "stays" ? "Check-in" : "Pickup")}
                  </Text>
                </Pressable>
                <Pressable
                  style={styles.searchMetaChip}
                  onPress={() => openSearch("when")}
                  accessibilityRole="button"
                  accessibilityLabel="Select check-out date"
                  hitSlop={6}
                >
                  <MaterialIcons name="event" size={14} color={stitchColors.onSurfaceVariant} />
                  <Text style={styles.searchMetaText}>
                    {formatSearchDate(checkOut) || (mode === "stays" ? "Check-out" : "Return")}
                  </Text>
                </Pressable>
                <Pressable
                  style={styles.searchMetaChip}
                  onPress={() => openSearch("who")}
                  accessibilityRole="button"
                  accessibilityLabel="Select guest count"
                  hitSlop={6}
                >
                  <MaterialIcons name="group" size={14} color={stitchColors.onSurfaceVariant} />
                  <Text style={styles.searchMetaText}>{guestCount} {guestCount === 1 ? "guest" : "guests"}</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.modeTabs}>
              {(["stays", "scooters", "cars"] as BrowseMode[]).map((value) => {
                const active = mode === value;
                const icon = value === "stays" ? "hotel" : value === "scooters" ? "two-wheeler" : "directions-car";
                return (
                  <Pressable
                    key={value}
                    onPress={() => {
                      if (value !== mode) {
                        setMode(value);
                        setStays([]);
                        setVehicles([]);
                      }
                    }}
                    style={[styles.modeTab, active && styles.modeTabActive]}
                    accessibilityRole="tab"
                    accessibilityLabel={value === "scooters" ? "Scooters" : value[0].toUpperCase() + value.slice(1)}
                    accessibilityState={{ selected: active }}
                  >
                    <MaterialIcons
                      name={icon}
                      size={18}
                      color={active ? stitchColors.onPrimary : stitchColors.onSurfaceVariant}
                    />
                    <Text style={[styles.modeTabText, active && styles.modeTabTextActive]}>
                      {value === "scooters" ? "Scooters" : value[0].toUpperCase() + value.slice(1)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.aiBanner}>
              <View style={styles.aiBannerHeader}>
                <View style={styles.aiTitleRow}>
                  <MaterialIcons name="auto-awesome" size={20} color={stitchColors.tertiary} />
                  <Text style={styles.sectionTitle}>Plan with Ask Me</Text>
                </View>
                <Pressable
                  onPress={() => selectTab("askme")}
                  style={styles.openChatButton}
                  accessibilityRole="button"
                >
                  <Text style={styles.openChatText}>Open chat</Text>
                </Pressable>
              </View>
              <Text style={styles.bodyText}>
                Get trip ideas grounded in Hopstay destinations and verified listings.
              </Text>
              <View style={styles.promptRow}>
                <Pressable style={styles.promptChip} onPress={() => selectTab("askme")}>
                  <Text style={styles.promptText}>Plan a weekend trip</Text>
                </Pressable>
                <Pressable style={styles.promptChip} onPress={() => selectTab("askme")}>
                  <Text style={styles.promptText}>Find local experiences</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Explore destinations</Text>
                {destinations.length > 0 ? (
                  <Text style={styles.countText}>{destinations.length} guides</Text>
                ) : null}
              </View>
              {destinationsLoading ? (
                <View style={styles.inlineState}>
                  <ActivityIndicator color={stitchColors.primary} />
                  <Text style={styles.stateText}>Loading destinations...</Text>
                </View>
              ) : destinationsError ? (
                <Pressable onPress={() => void loadDestinations()} style={styles.retryBox}>
                  <Text style={styles.errorText}>Couldn’t load destinations. Tap to retry.</Text>
                </Pressable>
              ) : destinations.length === 0 ? (
                <Text style={styles.stateText}>Destination guides will appear here when available.</Text>
              ) : (
                <FlatList
                  horizontal
                  data={destinations}
                  keyExtractor={(item) => item.id}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.destinationRail}
                  renderItem={({ item }) => (
                    <Pressable
                      style={styles.destinationCard}
                      onPress={() => navigate("Explore", {
                        slug: item.slug,
                        checkInDate: checkIn || undefined,
                        checkOutDate: checkOut || undefined,
                        guestsCount: guestCount,
                      })}
                      accessibilityRole="button"
                      accessibilityLabel={`Explore ${item.name}, ${item.stateName}`}
                    >
                      {`${item.name} ${item.slug}`.toLowerCase().includes("goa") ? (
                        <StitchReferenceImage kind="goa" imageUri={item.imageUrl} style={styles.destinationArtwork} />
                      ) : (
                        <View style={styles.destinationArtwork}>
                          <MaterialIcons name="landscape" size={34} color={stitchColors.primaryAccessible} />
                        </View>
                      )}
                      <View style={styles.destinationInfo}>
                        <Text style={styles.destinationName} numberOfLines={1}>{item.name}</Text>
                        <Text style={styles.destinationMeta} numberOfLines={1}>
                          {item.cityName}, {item.stateName}
                        </Text>
                      </View>
                    </Pressable>
                  )}
                />
              )}
            </View>

            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>{inventoryTitle}</Text>
                {!inventoryLoading && !inventoryError ? (
                  <Text style={styles.countText}>{inventory.length} found</Text>
                ) : null}
              </View>
              {inventoryLoading ? (
                <View style={styles.inlineState}>
                  <ActivityIndicator color={stitchColors.primary} />
                  <Text style={styles.stateText}>Loading verified listings...</Text>
                </View>
              ) : inventoryError ? (
                <Pressable onPress={() => setInventoryRetry((value) => value + 1)} style={styles.retryBox}>
                  <Text style={styles.errorText}>Couldn’t load listings. Tap to retry.</Text>
                </Pressable>
              ) : inventory.length === 0 ? (
                <View style={styles.emptyCard}>
                  <MaterialIcons name="travel-explore" size={30} color={stitchColors.primaryAccessible} />
                  <Text style={styles.emptyTitle}>No verified listings yet</Text>
                  <Text style={styles.bodyText}>
                    We’ll show listings here when they’re available on Hopstay.
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        }
        renderItem={({ item }) =>
          "basePricePaise" in item ? (
            <Pressable
              style={styles.listingCard}
              onPress={() => navigate("StayDetail", {
                slug: item.slug,
                checkInDate: checkIn || undefined,
                checkOutDate: checkOut || undefined,
                guestsCount: guestCount,
              })}
              accessibilityRole="button"
              accessibilityLabel={`View stay ${item.title}`}
            >
              <StitchReferenceImage kind="villa" imageUri={item.imageUrl} style={styles.listingArtwork} illustrative={!item.imageUrl} />
              <View style={styles.listingBody}>
                <View style={styles.listingTitleRow}>
                  <Text style={styles.listingTitle} numberOfLines={2}>{item.title}</Text>
                  {item.reviewCount > 0 ? (
                    <Text style={styles.ratingText}>
                      ★ {item.ratingAvg.toFixed(1)}
                    </Text>
                  ) : (
                    <Text style={styles.ratingText}>No reviews yet</Text>
                  )}
                </View>
                <Text style={styles.bodyText}>{item.locationLabel}</Text>
                <View style={styles.listingBottom}>
                  <Text style={styles.priceText}>
                    {formatPaiseToInr(item.basePricePaise)}
                    <Text style={styles.priceUnit}> / night</Text>
                  </Text>
                  <Text style={styles.badgeText}>{item.trustBadge}</Text>
                </View>
              </View>
            </Pressable>
          ) : (
            <Pressable
              style={styles.listingCard}
              onPress={() => navigate("RentalBooking", {
                vehicle: item,
                pickupDate: checkIn || undefined,
                returnDate: checkOut || undefined,
              })}
              accessibilityRole="button"
              accessibilityLabel={`View rental ${item.title}`}
            >
              <StitchReferenceImage
                kind={mode === "scooters" ? "scooter" : "car"}
                imageUri={item.imageUrl}
                style={styles.listingArtwork}
                illustrative={!item.imageUrl}
              />
              <View style={styles.listingBody}>
                <Text style={styles.listingTitle}>{item.title}</Text>
                <Text style={styles.bodyText}>{item.pickupHubLabel}</Text>
                <View style={styles.listingBottom}>
                  <Text style={styles.priceText}>
                    {formatPaiseToInr(item.dailyRatePaise)}
                    <Text style={styles.priceUnit}> / day</Text>
                  </Text>
                  <Text style={styles.badgeText}>
                    {item.commercialPlate ? "Commercial plate" : "Hopstay listing"}
                  </Text>
                </View>
              </View>
            </Pressable>
          )
        }
      />

      <Modal visible={searchOpen} animationType="slide" transparent onRequestClose={() => setSearchOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
          <View style={styles.sheetHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {searchSection === "where" ? "Where are you going?" : searchSection === "when" ? "Select dates" : "Add guests"}
              </Text>
              <Pressable
                onPress={() => setSearchOpen(false)}
                style={styles.closeButton}
                accessibilityRole="button"
                accessibilityLabel="Close search"
                hitSlop={8}
              >
                <MaterialIcons name="close" size={22} color={stitchColors.onSurface} />
              </Pressable>
            </View>
            <View style={styles.searchSectionTabs}>
              {([
                ["where", "Where"],
                ["when", "When"],
                ["who", "Guests"],
              ] as const).map(([section, label]) => (
                <Pressable
                  key={section}
                  style={[styles.searchSectionTab, searchSection === section && styles.searchSectionTabActive]}
                  onPress={() => setSearchSection(section)}
                  hitSlop={2}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: searchSection === section }}
                >
                  <Text style={[styles.searchSectionText, searchSection === section && styles.searchSectionTextActive]}>
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>

            {searchSection === "where" ? (
              <>
                <TextInput
                  value={query}
                  onChangeText={(text) => void handleSearchChange(text)}
                  placeholder="City, region or destination"
                  placeholderTextColor={stitchColors.onSurfaceVariant}
                  style={styles.searchInput}
                  autoFocus
                  accessibilityLabel="Search Hopstay destinations"
                />
                {searchLoading ? (
                  <View style={styles.inlineState}>
                    <ActivityIndicator color={stitchColors.primary} />
                    <Text style={styles.stateText}>Searching destinations...</Text>
                  </View>
                ) : searchError ? (
                  <Text style={styles.errorText}>Search is unavailable. Check your connection and try again.</Text>
                ) : suggestions.length > 0 ? (
                  <FlatList
                    data={suggestions}
                    keyExtractor={(item) => item.id}
                    keyboardShouldPersistTaps="handled"
                    renderItem={({ item }) => (
                      <Pressable
                        style={styles.suggestionRow}
                        onPress={() => {
                          setQuery(item.name);
                          setAppliedQuery(item.name);
                          setSearchOpen(false);
                          navigate("Explore", {
                            slug: item.slug,
                            checkInDate: checkIn || undefined,
                            checkOutDate: checkOut || undefined,
                            guestsCount: guestCount,
                          });
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={`Explore ${item.name}, ${item.subtitle}`}
                      >
                        <MaterialIcons name="location-on" size={20} color={stitchColors.primaryAccessible} />
                        <View>
                          <Text style={styles.suggestionTitle}>{item.name}</Text>
                          <Text style={styles.bodyText}>{item.subtitle}</Text>
                        </View>
                      </Pressable>
                    )}
                  />
                ) : query.trim() ? (
                  <Text style={styles.stateText}>No matching destinations found.</Text>
                ) : (
                  <Text style={styles.stateText}>Search Hopstay destinations.</Text>
                )}
              </>
            ) : null}

            {searchSection === "when" ? (
              <View style={styles.calendar}>
                <View style={styles.calendarHeader}>
                  <Pressable
                    style={styles.calendarArrow}
                    onPress={() => setCalendarMonth((month) => new Date(month.getFullYear(), month.getMonth() - 1, 1))}
                    accessibilityRole="button"
                    accessibilityLabel="Previous month"
                  >
                    <MaterialIcons name="chevron-left" size={24} color={stitchColors.onSurface} />
                  </Pressable>
                  <Text style={styles.calendarTitle}>
                    {new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric" }).format(calendarMonth)}
                  </Text>
                  <Pressable
                    style={styles.calendarArrow}
                    onPress={() => setCalendarMonth((month) => new Date(month.getFullYear(), month.getMonth() + 1, 1))}
                    accessibilityRole="button"
                    accessibilityLabel="Next month"
                  >
                    <MaterialIcons name="chevron-right" size={24} color={stitchColors.onSurface} />
                  </Pressable>
                </View>
                <View style={styles.calendarGrid}>
                  {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => (
                    <Text key={day} style={styles.weekday}>{day}</Text>
                  ))}
                  {Array.from({ length: new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1).getDay() }).map((_, index) => (
                    <View key={`empty-${index}`} style={styles.calendarDay} />
                  ))}
                  {Array.from({ length: new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate() }).map((_, index) => {
                    const date = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), index + 1);
                    const value = localDateKey(date);
                    const disabled = value < todayInIndia();
                    const selected = value === draftCheckIn || value === draftCheckOut;
                    return (
                      <Pressable
                        key={value}
                        style={[styles.calendarDay, selected && styles.calendarDaySelected, disabled && styles.calendarDayDisabled]}
                        onPress={() => chooseCalendarDate(date)}
                        disabled={disabled}
                        accessibilityRole="button"
                        accessibilityLabel={new Intl.DateTimeFormat("en-IN", { dateStyle: "full" }).format(date)}
                        accessibilityState={{ disabled, selected }}
                      >
                        <Text style={[styles.calendarDayText, selected && styles.calendarDayTextSelected, disabled && styles.calendarDayTextDisabled]}>
                          {index + 1}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <Text style={styles.stateText}>
                  {calendarError
                    ? "Select a check-out date to continue."
                    : draftCheckIn && draftCheckOut
                    ? `${formatSearchDate(draftCheckIn)} – ${formatSearchDate(draftCheckOut)}`
                    : draftCheckIn
                      ? "Choose your check-out date"
                      : "Choose check-in and check-out dates"}
                </Text>
              </View>
            ) : null}

            {searchSection === "who" ? (
              <View style={styles.guestSelector}>
                <View style={styles.guestCopy}>
                  <Text style={styles.suggestionTitle}>Guests</Text>
                  <Text style={styles.bodyText}>Select the number of travellers</Text>
                </View>
                <Pressable
                  style={styles.guestStep}
                  onPress={() => setDraftGuestCount((count) => Math.max(1, count - 1))}
                  disabled={draftGuestCount <= 1}
                  accessibilityRole="button"
                  accessibilityLabel="Remove one guest"
                  accessibilityState={{ disabled: draftGuestCount <= 1 }}
                >
                  <MaterialIcons name="remove" size={20} color={draftGuestCount <= 1 ? stitchColors.outline : stitchColors.onSurface} />
                </Pressable>
                <Text style={styles.guestCount}>{draftGuestCount}</Text>
                <Pressable
                  style={styles.guestStep}
                  onPress={() => setDraftGuestCount((count) => Math.min(16, count + 1))}
                  disabled={draftGuestCount >= 16}
                  accessibilityRole="button"
                  accessibilityLabel="Add one guest"
                  accessibilityState={{ disabled: draftGuestCount >= 16 }}
                >
                  <MaterialIcons name="add" size={20} color={draftGuestCount >= 16 ? stitchColors.outline : stitchColors.onSurface} />
                </Pressable>
              </View>
            ) : null}
            <Pressable
              style={styles.applySearchButton}
              onPress={applySearch}
              accessibilityRole="button"
              accessibilityLabel="Apply search filters"
            >
              <Text style={styles.applySearchText}>Search listings</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: stitchColors.surface },
  listContent: { paddingBottom: 24 },
  headerContent: { padding: stitchSpacing.gutterMd, gap: stitchSpacing.gutterLg },
  headerTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandIcon: {
    width: 40,
    height: 40,
    borderRadius: stitchRadii.full,
    backgroundColor: stitchColors.primaryAccessible,
    alignItems: "center",
    justifyContent: "center",
  },
  brandMark: { ...stitchTypography.titleMd, color: stitchColors.onPrimary },
  brandText: { ...stitchTypography.headlineSm, color: stitchColors.onSurface },
  brandTagline: { ...stitchTypography.bodySm, color: stitchColors.onSurfaceVariant },
  askMeButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: stitchColors.tertiary,
    paddingHorizontal: 14,
    borderRadius: stitchRadii.full,
  },
  askMeText: { ...stitchTypography.labelMd, color: stitchColors.onTertiary },
  searchBox: {
    minHeight: 88,
    backgroundColor: stitchColors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: stitchColors.outlineVariant,
    borderRadius: stitchRadii.default,
    padding: 10,
    gap: 8,
  },
  searchMainRow: { minHeight: 38, flexDirection: "row", alignItems: "center", gap: 8 },
  searchMain: { flex: 1, minHeight: 44, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 6 },
  searchTitle: { ...stitchTypography.titleMd, color: stitchColors.onSurface },
  searchAction: { minHeight: 36, justifyContent: "center", paddingHorizontal: 16, borderRadius: stitchRadii.full, backgroundColor: stitchColors.primaryAccessible },
  searchActionText: { ...stitchTypography.labelMd, color: stitchColors.onPrimary },
  searchMeta: { flexDirection: "row", gap: 6, paddingTop: 8, borderTopWidth: 1, borderTopColor: stitchColors.outlineVariant },
  searchMetaChip: { flex: 1, minHeight: 32, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5, paddingHorizontal: 4, borderRadius: stitchRadii.sm, backgroundColor: stitchColors.surfaceContainerLow },
  searchMetaText: { ...stitchTypography.labelMd, color: stitchColors.onSurfaceVariant },
  modeTabs: { flexDirection: "row", gap: 8 },
  modeTab: {
    minHeight: 48,
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: stitchRadii.full,
    backgroundColor: stitchColors.surfaceContainer,
  },
  modeTabActive: { backgroundColor: stitchColors.primaryAccessible },
  modeTabText: { ...stitchTypography.labelMd, color: stitchColors.onSurfaceVariant },
  modeTabTextActive: { color: stitchColors.onPrimary },
  aiBanner: {
    backgroundColor: stitchColors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: stitchColors.outlineVariant,
    borderRadius: stitchRadii.md,
    padding: 16,
    gap: 12,
  },
  aiBannerHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  aiTitleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  sectionTitle: { ...stitchTypography.headlineSm, color: stitchColors.onSurface },
  openChatButton: { minHeight: 40, justifyContent: "center", paddingHorizontal: 12 },
  openChatText: { ...stitchTypography.labelMd, color: stitchColors.onSurface },
  bodyText: { ...stitchTypography.bodySm, color: stitchColors.onSurfaceVariant, lineHeight: 19 },
  promptRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  promptChip: {
    minHeight: 40,
    justifyContent: "center",
    backgroundColor: stitchColors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: stitchColors.outlineVariant,
    paddingHorizontal: 12,
    borderRadius: stitchRadii.full,
  },
  promptText: { ...stitchTypography.labelMd, color: stitchColors.onSurface },
  section: { gap: 12 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  countText: { ...stitchTypography.bodySm, color: stitchColors.onSurfaceVariant },
  destinationRail: { gap: 12, paddingRight: 16 },
  destinationCard: {
    width: 156,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: stitchColors.outlineVariant,
    borderRadius: stitchRadii.md,
    backgroundColor: stitchColors.surfaceContainerLowest,
  },
  destinationArtwork: {
    height: 92,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: stitchColors.surfaceVariant,
  },
  destinationInfo: { padding: 10, gap: 2 },
  destinationName: { ...stitchTypography.titleMd, color: stitchColors.onSurface },
  destinationMeta: { ...stitchTypography.bodySm, color: stitchColors.onSurfaceVariant },
  inlineState: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 10 },
  stateText: { ...stitchTypography.bodySm, color: stitchColors.onSurfaceVariant },
  errorText: { ...stitchTypography.bodySm, color: stitchColors.error },
  retryBox: { minHeight: 48, justifyContent: "center", padding: 12, borderRadius: 12, backgroundColor: stitchColors.errorContainer },
  emptyCard: {
    minHeight: 160,
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    padding: 20,
    borderRadius: stitchRadii.md,
    backgroundColor: stitchColors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: stitchColors.outlineVariant,
  },
  emptyTitle: { ...stitchTypography.titleMd, color: stitchColors.onSurface },
  listingCard: {
    marginHorizontal: 16,
    marginBottom: 14,
    overflow: "hidden",
    backgroundColor: stitchColors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: stitchColors.outlineVariant,
    borderRadius: stitchRadii.md,
  },
  listingArtwork: {
    aspectRatio: 4 / 3,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: stitchColors.surfaceContainer,
  },
  listingBody: { padding: 16, gap: 6 },
  listingTitleRow: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  listingTitle: { ...stitchTypography.titleMd, color: stitchColors.onSurface, flex: 1 },
  ratingText: { ...stitchTypography.labelMd, color: stitchColors.onSurface },
  listingBottom: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 8, marginTop: 4 },
  priceText: { ...stitchTypography.monoMd, color: stitchColors.onSurface },
  priceUnit: { ...stitchTypography.bodySm, color: stitchColors.onSurfaceVariant },
  badgeText: { ...stitchTypography.labelSm, color: stitchColors.primaryAccessible },
  modalBackdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(23,43,58,0.52)" },
  modalSheet: {
    minHeight: "55%",
    maxHeight: "85%",
    backgroundColor: stitchColors.surface,
    borderTopLeftRadius: stitchRadii.xl,
    borderTopRightRadius: stitchRadii.xl,
    padding: 20,
    gap: 14,
  },
  sheetHandle: { width: 36, height: 4, alignSelf: "center", borderRadius: 2, backgroundColor: stitchColors.outlineVariant },
  modalHeader: { minHeight: 48, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  modalTitle: { ...stitchTypography.headlineSm, color: stitchColors.onSurface },
  closeButton: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  searchInput: {
    minHeight: 50,
    backgroundColor: stitchColors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: stitchColors.outlineVariant,
    borderRadius: stitchRadii.default,
    paddingHorizontal: 14,
    fontFamily: "HankenGrotesk-Regular",
    fontSize: 16,
    color: stitchColors.onSurface,
  },
  suggestionRow: {
    minHeight: 60,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: stitchColors.outlineVariant,
  },
  suggestionTitle: { ...stitchTypography.titleMd, color: stitchColors.onSurface },
  searchSectionTabs: { flexDirection: "row", padding: 4, borderRadius: stitchRadii.full, backgroundColor: stitchColors.surfaceContainer },
  searchSectionTab: { minHeight: 40, flex: 1, alignItems: "center", justifyContent: "center", borderRadius: stitchRadii.full },
  searchSectionTabActive: { backgroundColor: stitchColors.surfaceContainerLowest, elevation: 1 },
  searchSectionText: { ...stitchTypography.labelMd, color: stitchColors.onSurfaceVariant },
  searchSectionTextActive: { color: stitchColors.onSurface },
  calendar: { gap: 10 },
  calendarHeader: { minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  calendarArrow: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  calendarTitle: { ...stitchTypography.titleMd, color: stitchColors.onSurface },
  calendarGrid: { flexDirection: "row", flexWrap: "wrap" },
  weekday: { width: `${100 / 7}%`, height: 36, textAlign: "center", textAlignVertical: "center", ...stitchTypography.labelSm, color: stitchColors.onSurfaceVariant },
  calendarDay: { width: `${100 / 7}%`, height: 44, alignItems: "center", justifyContent: "center", borderRadius: stitchRadii.full },
  calendarDaySelected: { backgroundColor: stitchColors.primaryAccessible },
  calendarDayDisabled: { opacity: 0.4 },
  calendarDayText: { ...stitchTypography.bodyMd, color: stitchColors.onSurface },
  calendarDayTextSelected: { color: stitchColors.onPrimary },
  calendarDayTextDisabled: { color: stitchColors.onSurfaceVariant },
  guestSelector: { minHeight: 76, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8 },
  guestCopy: { flex: 1, gap: 4 },
  guestStep: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: stitchColors.outlineVariant, borderRadius: stitchRadii.full },
  guestCount: { minWidth: 28, textAlign: "center", ...stitchTypography.monoMd, color: stitchColors.onSurface },
  applySearchButton: { minHeight: 50, alignItems: "center", justifyContent: "center", borderRadius: stitchRadii.full, backgroundColor: stitchColors.primaryAccessible },
  applySearchText: { ...stitchTypography.labelLg, color: stitchColors.onPrimary },
});

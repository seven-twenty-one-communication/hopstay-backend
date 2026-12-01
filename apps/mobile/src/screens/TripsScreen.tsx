import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, radii, spacing } from "@travellgo/design-tokens";
import { formatPaiseToInr } from "../api/location";

export interface MobileTripItem {
  id: string;
  bookingRef: string;
  propertyTitle: string;
  locationLabel: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  guestsCount: number;
  totalAmountPaise: number;
  status: "CONFIRMED" | "CANCELLED";
}

export function TripsScreen({
  trips,
  onCancelTrip,
}: {
  trips: MobileTripItem[];
  onCancelTrip: (id: string) => void;
}) {
  if (trips.length === 0) {
    return (
      <View style={styles.emptyCard}>
        <Text style={styles.emptyTitle}>No trips booked yet</Text>
        <Text style={styles.emptyBody}>
          Tap any stay in Explore to reserve dates and generate your Scapia-style Digital Travel Pass.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.list}>
      {trips.map((trip) => (
        <View
          key={trip.id}
          style={[
            styles.passCard,
            trip.status === "CANCELLED" && styles.passCancelled,
          ]}
        >
          <View style={styles.passTop}>
            <Text style={styles.passBadge}>{trip.status}</Text>
            <Text style={styles.passRef}>{trip.bookingRef}</Text>
          </View>

          <Text style={styles.passTitle}>{trip.propertyTitle}</Text>
          <Text style={styles.passSub}>
            {trip.locationLabel} · {trip.checkInDate} → {trip.checkOutDate}
          </Text>

          <View style={styles.perforatedDivider} />

          <View style={styles.passBottom}>
            <View>
              <Text style={styles.passMeta}>
                {trip.nights} night(s) · {trip.guestsCount} guest(s)
              </Text>
              <Text style={styles.passPrice}>
                {formatPaiseToInr(trip.totalAmountPaise)}
              </Text>
            </View>

            {trip.status === "CONFIRMED" && (
              <Pressable
                onPress={() => onCancelTrip(trip.id)}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
            )}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.line,
    padding: spacing.lg,
  },
  emptyTitle: { fontSize: 17, fontWeight: "700", color: colors.ink },
  emptyBody: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 20,
    color: colors.inkSoft,
  },
  passCard: {
    backgroundColor: colors.ink,
    borderRadius: radii.pass,
    padding: spacing.lg,
  },
  passCancelled: {
    opacity: 0.65,
  },
  passTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  passBadge: {
    color: colors.primarySoft,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
  },
  passRef: {
    color: colors.line,
    fontSize: 11,
    fontWeight: "700",
  },
  passTitle: {
    marginTop: spacing.sm,
    color: colors.surface,
    fontSize: 18,
    fontWeight: "700",
  },
  passSub: {
    marginTop: 4,
    color: colors.line,
    fontSize: 12,
  },
  perforatedDivider: {
    marginVertical: spacing.md,
    borderTopWidth: 1,
    borderStyle: "dashed",
    borderTopColor: "rgba(255,255,255,0.25)",
  },
  passBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  passMeta: { color: colors.line, fontSize: 11 },
  passPrice: {
    marginTop: 2,
    color: colors.surface,
    fontSize: 16,
    fontWeight: "700",
  },
  cancelBtn: {
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  cancelText: { color: colors.surface, fontSize: 12, fontWeight: "600" },
});

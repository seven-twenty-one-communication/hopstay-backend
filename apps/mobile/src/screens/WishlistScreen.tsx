import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, radii, spacing } from "@travellgo/design-tokens";
import { formatPaiseToInr, MOBILE_STAYS } from "../api/location";

export function WishlistScreen() {
  const [savedIds, setSavedIds] = useState<string[]>([
    MOBILE_STAYS[0].id,
    MOBILE_STAYS[1].id,
  ]);

  const saved = MOBILE_STAYS.filter((s) => savedIds.includes(s.id));

  if (saved.length === 0) {
    return (
      <View style={styles.emptyCard}>
        <Text style={styles.emptyTitle}>Saved Wishlist is Empty</Text>
        <Text style={styles.emptyBody}>
          Save stays from Explore to compare pricing and book later.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.list}>
      {saved.map((stay) => (
        <View key={stay.id} style={styles.card}>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{stay.title}</Text>
              <Text style={styles.sub}>{stay.locationLabel}</Text>
              <Text style={styles.price}>
                {formatPaiseToInr(stay.pricePerNightPaise)} / night
              </Text>
            </View>
            <Pressable
              onPress={() =>
                setSavedIds((prev) => prev.filter((id) => id !== stay.id))
              }
              style={styles.removeBtn}
            >
              <Text style={styles.removeText}>♥ Saved</Text>
            </Pressable>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.line,
    padding: spacing.lg,
  },
  emptyTitle: { fontSize: 17, fontWeight: "700", color: colors.ink },
  emptyBody: { marginTop: 6, fontSize: 13, color: colors.inkSoft },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.line,
    padding: spacing.md,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: { fontSize: 15, fontWeight: "700", color: colors.ink },
  sub: { fontSize: 12, color: colors.mutedText, marginTop: 2 },
  price: {
    marginTop: 6,
    fontSize: 13,
    fontWeight: "700",
    color: colors.primaryAccessible,
  },
  removeBtn: {
    backgroundColor: colors.primarySoft,
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  removeText: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.primaryAccessible,
  },
});

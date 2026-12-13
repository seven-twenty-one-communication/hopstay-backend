import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { formatPaiseToInr } from "../api/location";
import { stitchColors, stitchRadii, stitchSpacing } from "../theme/stitch";

export interface MobileMapMarker {
  id: string;
  title: string;
  subtitle: string;
  pricePaise: number;
  latitude: number;
  longitude: number;
}

/**
 * 100% Free, Zero-API-Key Map Adapter for Mobile.
 * Renders internal DB coordinates as interactive price-pill pins without paid Google/Mapbox SDKs.
 */
export function FreeMapAdapter({
  markers,
  activeId,
  onSelect,
}: {
  markers: MobileMapMarker[];
  activeId: string | null;
  onSelect: (id: string) => void;
}) {
  const lats = markers.map((m) => m.latitude);
  const lngs = markers.map((m) => m.longitude);
  const minLat = lats.length ? Math.min(...lats) - 0.5 : 8;
  const maxLat = lats.length ? Math.max(...lats) + 0.5 : 35;
  const minLng = lngs.length ? Math.min(...lngs) - 0.5 : 68;
  const maxLng = lngs.length ? Math.max(...lngs) + 0.5 : 90;

  const activeMarker =
    markers.find((m) => m.id === activeId) ?? markers[0] ?? null;

  return (
    <View style={styles.canvas}>
      <View style={styles.badge}>
        <Text style={styles.badgeText}>
          Internal PostGIS Map · Zero Paid Map SDK
        </Text>
      </View>

      {markers.map((marker) => {
        const leftPct =
          ((marker.longitude - minLng) / Math.max(0.01, maxLng - minLng)) * 74 +
          10;
        const topPct =
          (1 - (marker.latitude - minLat) / Math.max(0.01, maxLat - minLat)) *
            60 +
          16;
        const isActive = marker.id === activeId;

        return (
          <Pressable
            key={marker.id}
            onPress={() => onSelect(marker.id)}
            style={[
              styles.pin,
              { left: `${leftPct}%`, top: `${topPct}%` },
              isActive && styles.pinActive,
            ]}
          >
            <Text style={[styles.pinText, isActive && styles.pinTextActive]}>
              {formatPaiseToInr(marker.pricePaise)}
            </Text>
          </Pressable>
        );
      })}

      {activeMarker ? (
        <View style={styles.bottomCard}>
          <View style={styles.bottomLeft}>
            <Text style={styles.bottomTitle}>{activeMarker.title}</Text>
            <Text style={styles.bottomSub}>
              {activeMarker.subtitle} · {activeMarker.latitude.toFixed(2)},{" "}
              {activeMarker.longitude.toFixed(2)}
            </Text>
          </View>
          <Text style={styles.bottomPrice}>
            {formatPaiseToInr(activeMarker.pricePaise)}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  canvas: {
    height: 360,
    borderRadius: stitchRadii.xl,
    borderWidth: 1,
    borderColor: stitchColors.outlineVariant,
    backgroundColor: stitchColors.surfaceContainerLow,
    overflow: "hidden",
    position: "relative",
  },
  badge: {
    position: "absolute",
    top: 12,
    left: 12,
    zIndex: 10,
    backgroundColor: stitchColors.surfaceContainerLowest,
    borderRadius: stitchRadii.full,
    paddingHorizontal: stitchSpacing.gutterSm + 2,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: stitchColors.outlineVariant,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: stitchColors.onSurface,
  },
  pin: {
    position: "absolute",
    backgroundColor: stitchColors.surfaceContainerLowest,
    borderRadius: stitchRadii.full,
    borderWidth: 1,
    borderColor: stitchColors.outlineVariant,
    paddingHorizontal: 10,
    paddingVertical: 5,
    zIndex: 10,
  },
  pinActive: {
    backgroundColor: stitchColors.onSurface,
    borderColor: stitchColors.onSurface,
    zIndex: 20,
  },
  pinText: {
    fontSize: 11,
    fontWeight: "700",
    color: stitchColors.onSurface,
  },
  pinTextActive: {
    color: stitchColors.surfaceContainerLowest,
  },
  bottomCard: {
    position: "absolute",
    left: stitchSpacing.gutterSm,
    right: stitchSpacing.gutterSm,
    bottom: stitchSpacing.gutterSm,
    backgroundColor: stitchColors.surfaceContainerLowest,
    borderRadius: stitchRadii.md,
    borderWidth: 1,
    borderColor: stitchColors.outlineVariant,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    zIndex: 25,
  },
  bottomLeft: { flex: 1, paddingRight: 8 },
  bottomTitle: { fontSize: 13, fontWeight: "700", color: stitchColors.onSurface },
  bottomSub: { fontSize: 11, color: stitchColors.onSurfaceVariant, marginTop: 2 },
  bottomPrice: { fontSize: 13, fontWeight: "700", color: stitchColors.primary },
});

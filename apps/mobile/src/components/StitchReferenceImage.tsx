import React, { ReactNode } from "react";
import { ImageBackground, ImageStyle, StyleProp, StyleSheet, Text, ViewStyle } from "react-native";
import { stitchIllustrativeAssets } from "../mock/stitchIllustrativeAssets";
import { stitchColors, stitchRadii, stitchTypography } from "../theme/stitch";

type ReferenceImageKind = keyof typeof stitchIllustrativeAssets;

export function StitchReferenceImage({
  kind,
  imageUri,
  style,
  imageStyle,
  illustrative = false,
  children,
}: {
  kind: ReferenceImageKind;
  imageUri?: string | null;
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
  illustrative?: boolean;
  children?: ReactNode;
}) {
  return (
    <ImageBackground
      source={{ uri: imageUri?.trim() || stitchIllustrativeAssets[kind] }}
      resizeMode="cover"
      style={[styles.image, style]}
      imageStyle={imageStyle}
      accessibilityIgnoresInvertColors
    >
      {illustrative ? (
        <Text style={styles.label}>Illustrative reference image</Text>
      ) : null}
      {children}
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  image: {
    overflow: "hidden",
    backgroundColor: stitchColors.surfaceContainer,
  },
  label: {
    alignSelf: "flex-start",
    margin: 8,
    marginTop: "auto",
    paddingHorizontal: 8,
    paddingVertical: 5,
    overflow: "hidden",
    borderRadius: stitchRadii.sm,
    backgroundColor: "rgba(23,43,58,0.82)",
    ...stitchTypography.labelSm,
    color: "#FFFFFF",
  },
});

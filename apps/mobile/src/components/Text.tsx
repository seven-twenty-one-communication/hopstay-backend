import React from 'react';
import { Text as RNText, TextProps as RNTextProps, StyleSheet } from 'react-native';
import { stitchTypography, stitchColors } from '../theme/stitch';

export interface TextProps extends RNTextProps {
  variant?: keyof typeof stitchTypography;
  color?: string;
}

export function Text({ variant = 'bodyMd', color = stitchColors.onSurface, style, ...props }: TextProps) {
  const typographyStyle = stitchTypography[variant];
  return (
    <RNText style={[typographyStyle, { color }, style]} {...props} />
  );
}

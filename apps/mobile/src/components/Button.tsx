import React from 'react';
import { TouchableOpacity, TouchableOpacityProps, StyleSheet, View, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { stitchColors, stitchRadii } from '../theme/stitch';
import { Text } from './Text';
import { MaterialIcons } from '@expo/vector-icons';

export interface ButtonProps extends TouchableOpacityProps {
  label: string;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost';
  icon?: keyof typeof MaterialIcons.glyphMap;
  loading?: boolean;
}

export function Button({ label, variant = 'primary', icon, loading, style, disabled, ...props }: ButtonProps) {
  const isPrimary = variant === 'primary';
  const isOutline = variant === 'outline';

  const content = (
    <View style={styles.content}>
      {loading ? (
        <ActivityIndicator color={isPrimary ? stitchColors.onPrimary : stitchColors.onSurface} />
      ) : (
        <>
          {icon && (
            <MaterialIcons
              name={icon}
              size={18}
              color={isPrimary ? stitchColors.onPrimary : stitchColors.onSurface}
              style={styles.icon}
            />
          )}
          <Text
            variant="labelLg"
            color={isPrimary ? stitchColors.onPrimary : stitchColors.onSurface}
          >
            {label}
          </Text>
        </>
      )}
    </View>
  );

  const buttonStyle = [
    styles.base,
    isOutline && styles.outline,
    variant === 'ghost' && styles.ghost,
    disabled && styles.disabled,
    style,
  ];

  if (isPrimary) {
    return (
      <TouchableOpacity activeOpacity={0.8} disabled={disabled || loading} style={buttonStyle} {...props}>
        <LinearGradient
          colors={[stitchColors.primary, stitchColors.primaryContainer]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.gradient}
        >
          {content}
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity activeOpacity={0.8} disabled={disabled || loading} style={buttonStyle} {...props}>
      {content}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    height: 48,
    borderRadius: stitchRadii.full,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  gradient: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  outline: {
    backgroundColor: stitchColors.surfaceContainerLowest,
    borderWidth: 1,
    borderColor: stitchColors.outlineVariant,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    marginRight: 8,
  },
  disabled: {
    opacity: 0.6,
  },
});

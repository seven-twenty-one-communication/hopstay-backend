export const colors = {
  // Hopstay Brand Palette (Material Design 3)
  // Light Mode
  primary: "#A6331B",
  onPrimary: "#FFFFFF",
  primaryContainer: "#C84B31",
  onPrimaryContainer: "#FFFBFF",
  
  secondary: "#2C694E",
  onSecondary: "#FFFFFF",
  secondaryContainer: "#AEEECB",
  onSecondaryContainer: "#316E52",
  
  tertiary: "#00647D",
  onTertiary: "#FFFFFF",
  tertiaryContainer: "#007F9D",
  onTertiaryContainer: "#FAFDFF",
  
  error: "#BA1A1A",
  onError: "#FFFFFF",
  errorContainer: "#FFDAD6",
  onErrorContainer: "#93000A",
  
  background: "#FBF9F6",
  onBackground: "#1B1C1A",
  
  surface: "#FBF9F6",
  onSurface: "#1B1C1A",
  surfaceDim: "#DBDAD7",
  surfaceBright: "#FBF9F6",
  surfaceContainerLowest: "#FFFFFF",
  surfaceContainerLow: "#F5F3F0",
  surfaceContainer: "#EFEEEB",
  surfaceContainerHigh: "#EAE8E5",
  surfaceContainerHighest: "#E4E2DF",
  
  surfaceVariant: "#FDDBD4",
  onSurfaceVariant: "#58413C",
  
  outline: "#8C716B",
  outlineVariant: "#E0BFB9",
  
  inverseSurface: "#30312F",
  inverseOnSurface: "#F2F0ED",
  inversePrimary: "#FFB4A4",

  // Dark Mode
  darkPrimary: "#FFB4A4",
  darkOnPrimary: "#640D00",
  darkSecondary: "#95D4B3",
  darkOnSecondary: "#003824",
  darkTertiary: "#77D2F3",
  darkOnTertiary: "#003544",
  
  // Legacy compatibility (deprecated, use semantic tokens above)
  terracotta: "#A6331B",
  terracottaSoft: "#FDDBD4",
  success: "#2E7D5B",
  warning: "#C78A28",
  danger: "#BA1A1A",
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radii = {
  sm: 8,
  input: 12,
  card: 16,
  pass: 24,
  pill: 9999,
} as const;

export const typography = {
  h1: { size: 28, lineHeight: 34, weight: "700" as const },
  h2: { size: 22, lineHeight: 28, weight: "700" as const },
  h3: { size: 18, lineHeight: 24, weight: "600" as const },
  body: { size: 15, lineHeight: 22, weight: "400" as const },
  caption: { size: 13, lineHeight: 18, weight: "500" as const },
  micro: { size: 11, lineHeight: 14, weight: "600" as const },
} as const;

export const elevation = {
  card: "0 2px 12px rgba(23, 43, 58, 0.06)",
  floating: "0 8px 28px rgba(23, 43, 58, 0.12)",
} as const;

export const brand = {
  name: "HopStay",
  tagline: "Stay. Explore. Ride. Discover.",
} as const;

export const colors = {
  ink: "#19382F",
  inkSoft: "#40574F",
  paper: "#F7F5F0",
  surface: "#FFFFFF",
  muted: "#EBE8DF",
  mutedText: "#68746E",
  terracotta: "#BC654A",
  terracottaSoft: "#F1DED5",
  line: "#DDDCD3",
  success: "#52765B",
  warning: "#C78A28",
  danger: "#B83A3A",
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
  card: "0 2px 12px rgba(25, 56, 47, 0.06)",
  floating: "0 8px 28px rgba(25, 56, 47, 0.12)",
} as const;

export const brand = {
  name: "Indian Travelgo",
  tagline: "Stay. Explore. Ride. Discover.",
} as const;

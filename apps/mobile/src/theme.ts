/**
 * HiramBayan design tokens.
 * Reference structure inspired by awesome-design-md (Airbnb): warm marketplace canvas,
 * one confident brand accent, friendly rounded shapes, clear type hierarchy.
 * Colors are HiramBayan's own bayanihan palette (not Airbnb brand colors).
 */
export const colors = {
  // Brand
  primary: "#1E5B3F",
  primarySoft: "#EAF4EC",
  primaryBorder: "#2A6A4C",
  accent: "#E7B24A",
  accentSoft: "#FFF1D6",
  accentInk: "#3D2A10",

  // Canvas / surfaces
  canvas: "#F6F1E8",
  surface: "#FFFFFF",
  surfaceWarm: "#FFF9EF",

  // Ink
  ink: "#2D241C",
  inkMuted: "#6F6558",
  inkSubtle: "#8A7A63",
  inkOnPrimary: "#FFF9EF",
  inkOnPrimaryMuted: "#DCEFE3",

  // Lines
  line: "#ECDDC2",
  lineSoft: "#F0E6D2",

  // Feedback
  danger: "#B33A2B",
  dangerSoft: "#FBEAE7",
  success: "#1E5B3F",
} as const;

export const radius = {
  pill: 999,
  card: 20,
  cardLg: 24,
  control: 12,
  input: 12,
  badge: 999,
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const type = {
  title: { fontSize: 30, lineHeight: 36, fontWeight: "900" as const, color: colors.ink },
  heroTitle: { fontSize: 40, lineHeight: 44, fontWeight: "900" as const, color: colors.inkOnPrimary },
  section: { fontSize: 18, fontWeight: "800" as const, color: colors.ink },
  body: { fontSize: 14, lineHeight: 21, color: "#5A4A3A" },
  label: { fontSize: 13, fontWeight: "700" as const, color: "#5B3A1A" },
  meta: { fontSize: 12, lineHeight: 18, color: colors.inkMuted },
  eyebrow: { fontSize: 12, fontWeight: "800" as const, letterSpacing: 0.8, textTransform: "uppercase" as const },
} as const;

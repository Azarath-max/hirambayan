export type CardTheme = {
  key: string;
  label: string;
  color: string;
  border: string;
  colors?: readonly [string, string];
};

export const CARD_COLORS: CardTheme[] = [
  { key: "green", label: "Bayanihan Green", color: "#1E5B3F", border: "#2A6A4C" },
  { key: "blue", label: "Dagat Blue", color: "#1F4F6A", border: "#2E6585" },
  { key: "brown", label: "Lupa Brown", color: "#6A4A2E", border: "#7D5A3A" },
  { key: "ube", label: "Ube", color: "#5A3E7A", border: "#6D5290" },
  { key: "dusk", label: "Dusk", color: "#7A3E3E", border: "#8F4E4E" },
  { key: "charcoal", label: "Charcoal", color: "#2F3A3A", border: "#445252" },
];

export const CUSTOM_GRADIENT_KEY = "custom_gradient";
export const DEFAULT_CARD_COLOR = "green";

export function hslToHex(h: number, s: number, l: number): string {
  const ss = s / 100;
  const ll = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = ss * Math.min(ll, 1 - ll);
  const f = (n: number) => ll - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (x: number) => Math.round(x * 255).toString(16).padStart(2, "0");
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`;
}

export function makeCustomGradientTheme(from: string, to: string): CardTheme {
  return {
    key: CUSTOM_GRADIENT_KEY,
    label: "Custom Gradient",
    color: from,
    border: to,
    colors: [from, to],
  };
}

export function getCardTheme(key?: string | null): CardTheme {
  return CARD_COLORS.find((c) => c.key === key) ?? CARD_COLORS[0];
}

export function resolveCardTheme(key?: string | null, customFrom?: string, customTo?: string): CardTheme {
  if (key === CUSTOM_GRADIENT_KEY && customFrom && customTo) {
    return makeCustomGradientTheme(customFrom, customTo);
  }
  return getCardTheme(key);
}

export function cardHeroStyle(theme: CardTheme) {
  const base = { backgroundColor: theme.color, borderColor: theme.border };
  if (theme.colors) {
    // Web supports CSS gradients via backgroundImage; native falls back to solid backgroundColor.
    return { ...base, backgroundImage: `linear-gradient(135deg, ${theme.colors[0]}, ${theme.colors[1]})` } as any;
  }
  return base;
}

export function prefsKey(userId: string) {
  return `hb_prefs_${userId}`;
}

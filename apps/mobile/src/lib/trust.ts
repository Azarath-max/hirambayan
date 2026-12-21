export function trustTier(score: number): { label: string; color: string; bg: string } {
  if (score >= 100) return { label: "Gold", color: "#D4A017", bg: "#FFF3C4" };
  if (score >= 76) return { label: "", color: "#D4A017", bg: "#FFF8DB" }; // good: color number only
  if (score >= 51) return { label: "Silver", color: "#7A8694", bg: "#EEF2F6" };
  if (score >= 26) return { label: "Bronze", color: "#B0682A", bg: "#FBE9D7" };
  return { label: "Risk", color: "#C0352B", bg: "#FBEAE7" };
}

export function trustLabel(score: number): string {
  const t = trustTier(score);
  return t.label ? `${score} (${t.label})` : `${score}`;
}

export function trustTier(score: number): { label: string; color: string; bg: string } {
  if (score >= 76) return { label: "Gold", color: "#8A5A00", bg: "#FFF3C4" };
  if (score >= 51) return { label: "Silver", color: "#5A6470", bg: "#EEF2F6" };
  if (score >= 26) return { label: "Bronze", color: "#8A4B1A", bg: "#FBE9D7" };
  return { label: "Risk", color: "#B33A2B", bg: "#FBEAE7" };
}

export function trustLabel(score: number): string {
  const t = trustTier(score);
  return `${score} (${t.label})`;
}

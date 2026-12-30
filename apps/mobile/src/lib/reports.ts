export const REPORT_REASONS = [
  { value: "DAMAGED_ITEM", label: "Damaged item" },
  { value: "MISSING_PART", label: "Missing part" },
  { value: "NO_RETURN", label: "Not returned" },
  { value: "MISUSE", label: "Misused item" },
  { value: "OTHER", label: "Other (specify)" },
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number]["value"];

export const REPORT_REASON_LABELS: Record<string, string> = {
  ITEM_RETURNED_BROKEN: "Item returned broken",
  DAMAGED_ITEM: "Damaged item",
  MISSING_PART: "Missing part",
  NO_RETURN: "Not returned",
  MISUSE: "Misused item",
  OTHER: "Other",
};

export function reportReasonLabel(reason: string): string {
  return REPORT_REASON_LABELS[reason] ?? reason;
}

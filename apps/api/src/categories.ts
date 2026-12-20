export type ToolCategory = {
  key: string;
  label: string;
  description: string;
  examples: string[];
};

// Usage-based classification for borrowed items.
export const TOOL_CATEGORIES: ToolCategory[] = [
  { key: "plumbing", label: "Plumbing", description: "Pipes, leaks, faucets, and drains.", examples: ["pipe wrench", "plunger", "teflon tape"] },
  { key: "electrical", label: "Electrical", description: "Wiring, outlets, and basic electrical fixes.", examples: ["multimeter", "wire stripper", "drill"] },
  { key: "cleaning", label: "Cleaning", description: "Home and yard cleaning tasks.", examples: ["pressure washer", "vacuum", "floor polisher"] },
  { key: "gardening", label: "Gardening", description: "Plants, lawn, and outdoor care.", examples: ["grass cutter", "shovel", "pruning shears"] },
  { key: "carpentry", label: "Carpentry", description: "Woodwork, repair, and assembly.", examples: ["hammer", "saw", "sander"] },
  { key: "painting", label: "Painting", description: "Paint jobs and surface prep.", examples: ["paint roller", "ladder", "scraper"] },
  { key: "automotive", label: "Automotive", description: "Basic car/motorbike maintenance.", examples: ["jack", "socket set", "tire inflator"] },
  { key: "cooking", label: "Cooking", description: "Food prep for gatherings or events.", examples: ["large pot", "griller", "mixer"] },
  { key: "events", label: "Events", description: "Party, barangay, or family gathering needs.", examples: ["folding table", "sound system", "tent"] },
  { key: "electronics", label: "Electronics", description: "Gadgets and small tech tasks.", examples: ["soldering iron", "projector", "speaker"] },
  { key: "other", label: "Other", description: "Anything that doesn't fit the main groups.", examples: ["misc tools"] },
];

export const TOOL_CATEGORY_KEYS = new Set(TOOL_CATEGORIES.map((c) => c.key));

export function normalizeCategory(input: string): string {
  return input.trim().toLowerCase();
}

export function isValidCategory(input: string): boolean {
  return TOOL_CATEGORY_KEYS.has(normalizeCategory(input));
}

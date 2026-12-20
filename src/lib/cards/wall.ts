export const CARD_COUNT = 10_000;
export const MINIMUM_CARD_PRICE_CENTS = 199;

export function cardIdsForRows(firstRow: number, lastRow: number, columns: number): number[] {
  if (!Number.isInteger(columns) || columns < 1) return [];
  const first = Math.max(0, Math.floor(firstRow)) * columns + 1;
  const last = Math.min(CARD_COUNT, (Math.floor(lastRow) + 1) * columns);
  return Array.from({length: Math.max(0, last - first + 1)}, (_, index) => first + index);
}

export function parseCardAmount(value: string): number | null {
  if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(value.trim())) return null;
  const [whole, fraction = ""] = value.trim().split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return cents >= MINIMUM_CARD_PRICE_CENTS ? cents : null;
}

export type LeaderboardEntry = {accountId: string; displayName: string; totalCents: number};
export type PaymentRecord = {accountId: string; displayName: string; amountCents: number; status: string};
export type PublicCard = {
  id: number;
  status: "available" | "owned" | "pending";
  thumbnailUrl?: string;
  imageUrl?: string;
  title?: string;
  description?: string;
  ownerName?: string;
  website?: string;
  additionalInfo?: string;
};

// For display of an already supplied transaction feed. The authoritative totals must come from the server.
export function rankPayments(records: PaymentRecord[]): LeaderboardEntry[] {
  const totals = new Map<string, LeaderboardEntry>();
  for (const record of records) {
    if (record.status !== "succeeded" || !Number.isSafeInteger(record.amountCents) || record.amountCents < MINIMUM_CARD_PRICE_CENTS) continue;
    const entry = totals.get(record.accountId) ?? {accountId: record.accountId, displayName: record.displayName, totalCents: 0};
    entry.totalCents += record.amountCents;
    totals.set(record.accountId, entry);
  }
  return [...totals.values()].sort((a, b) => b.totalCents - a.totalCents || a.accountId.localeCompare(b.accountId, "en"));
}

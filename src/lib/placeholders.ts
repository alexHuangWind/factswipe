const PLACEHOLDERS = Array.from(
  { length: 12 },
  (_, i) => `/placeholders/placeholder-${String(i + 1).padStart(2, "0")}.svg`,
);

// Deterministic: the same card keeps the same placeholder across refreshes.
export function placeholderFor(cardId: number): string {
  return PLACEHOLDERS[Math.abs(cardId) % PLACEHOLDERS.length];
}

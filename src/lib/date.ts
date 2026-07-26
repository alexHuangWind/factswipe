export function getTodayDate(): string {
  // 本地时区的 YYYY-MM-DD:今日卡组按用户本地午夜翻转,而非 UTC
  return new Date().toLocaleDateString("sv-SE");
}

export function isDateOnly(value: unknown): value is string {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
}


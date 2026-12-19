import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function formatRelativeDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const diffMs = Date.now() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function getLocalDateParts(date: Date, timeZone = "Asia/Kolkata") {
  try {
    const fmt = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    const parts = fmt.formatToParts(date);
    const year = Number(parts.find((p) => p.type === "year")?.value ?? date.getUTCFullYear());
    const month = Number(parts.find((p) => p.type === "month")?.value ?? date.getUTCMonth() + 1);
    const day = Number(parts.find((p) => p.type === "day")?.value ?? date.getUTCDate());
    return { year, month, day };
  } catch {
    return {
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate(),
    };
  }
}

export function getLocalDayNumber(date: Date, timeZone = "Asia/Kolkata"): number {
  const { year, month, day } = getLocalDateParts(date, timeZone);
  return Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
}

export function getPeriodKey(
  cadence: "DAILY" | "WEEKLY" | "LONG_TERM",
  date = new Date(),
  timeZone = "Asia/Kolkata"
): string {
  if (cadence === "LONG_TERM") return "LT:ALL";
  const { year, month, day } = getLocalDateParts(date, timeZone);
  const m = String(month).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  if (cadence === "DAILY") return `D:${year}-${m}-${d}`;
  // ISO week number from local calendar date
  const target = new Date(Date.UTC(year, month - 1, day));
  const dayNum = (target.getUTCDay() + 6) % 7;
  target.setUTCDate(target.getUTCDate() - dayNum + 3);
  const firstThursday = new Date(Date.UTC(target.getUTCFullYear(), 0, 4));
  const weekNum =
    1 + Math.round((target.getTime() - firstThursday.getTime()) / (7 * 86_400_000));
  return `W:${target.getUTCFullYear()}-W${String(weekNum).padStart(2, "0")}`;
}

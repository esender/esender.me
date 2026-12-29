import type { Season } from "@scene/types";

const berlin = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/Berlin",
  month: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function berlinPart(date: Date, type: Intl.DateTimeFormatPartTypes): number {
  const part = berlin.formatToParts(date).find((p) => p.type === type);
  return Number(part?.value);
}

/** Time of day in Berlin as a decimal hour, whatever the visitor's zone. */
export const berlinHour = (date = new Date()): number =>
  berlinPart(date, "hour") + berlinPart(date, "minute") / 60;

/** Meteorological season in Berlin. */
export function berlinSeason(date = new Date()): Season {
  const month = berlinPart(date, "month");
  if (month === 12 || month <= 2) return "winter";
  if (month <= 5) return "spring";
  if (month <= 8) return "summer";
  return "autumn";
}

/** `15.5` → `15:30`. */
export function formatHour(hour: number): string {
  const total = Math.round(hour * 60) % 1440;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

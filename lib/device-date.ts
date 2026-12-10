export type DeviceDateFormat = "short" | "long" | "year";

export function formatDeviceDate(date: Date, format: DeviceDateFormat): string {
  if (format === "year") {
    return String(date.getFullYear());
  }

  if (format === "long") {
    return date
      .toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" })
      .toUpperCase();
  }

  const parts = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).formatToParts(date);
  const day = parts.find((part) => part.type === "day")?.value;
  const month = parts.find((part) => part.type === "month")?.value;
  const year = parts.find((part) => part.type === "year")?.value;

  return day && month && year ? `${day} ${month.toUpperCase()} · ${year}` : date.toLocaleDateString();
}

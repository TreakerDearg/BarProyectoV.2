export function formatCurrency(value: number | null | undefined): string {
  const safe = Number(value ?? 0);
  if (!Number.isFinite(safe)) return "$0";
  return `$${safe.toLocaleString("es-AR", { maximumFractionDigits: 0 })}`;
}

export function formatTime(isoOrDate: string | Date | null | undefined): string {
  if (!isoOrDate) return "--";
  const d = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(d.getTime())) return "--";
  return d.toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return "";
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("es-AR", { day: "numeric", month: "short" });
}

export function pluralize(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export function prtyUnitStatusLabel(status: string | null | undefined): string {
  const s = String(status ?? "")
    .trim()
    .toUpperCase();
  switch (s) {
    case "AVAILABLE":
      return "Available";
    case "ON_HOLD":
      return "On hold";
    case "OCCUPIED":
      return "Occupied";
    case "MAINTENANCE":
      return "Maintenance";
    case "DISABLED":
      return "Disabled";
    default:
      return s || "Unknown";
  }
}

export function prtyUnitStatusBadgeClass(status: string | null | undefined): string {
  const s = String(status ?? "")
    .trim()
    .toUpperCase();
  switch (s) {
    case "AVAILABLE":
      return "bg-emerald-50 text-emerald-950 ring-emerald-200";
    case "ON_HOLD":
      return "bg-amber-50 text-amber-950 ring-amber-200";
    case "OCCUPIED":
      return "bg-sky-50 text-sky-950 ring-sky-200";
    case "MAINTENANCE":
      return "bg-orange-50 text-orange-950 ring-orange-200";
    case "DISABLED":
      return "bg-stone-100 text-stone-700 ring-stone-200";
    default:
      return "bg-muted text-muted-foreground ring-border";
  }
}

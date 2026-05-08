import { cn } from "@property-management/lib/cn";

type Tone = "success" | "info" | "warning" | "danger" | "neutral";

const toneClass: Record<Tone, string> = {
  success: "bg-teal-50 text-teal-900",
  info: "bg-sky-50 text-sky-900",
  warning: "bg-orange-50 text-orange-900",
  danger: "bg-red-50 text-red-900",
  neutral: "bg-stone-100 text-stone-700",
};

export function statusToneFromLabel(label: string): Tone {
  const u = label.toUpperCase().trim();

  // Explicit unit statuses (ensure each gets a color).
  if (u === "AVAILABLE") return "success";
  if (u === "ON_HOLD" || u === "ON HOLD") return "warning";
  if (u === "OCCUPIED") return "info";
  if (u === "MAINTENANCE") return "warning";
  if (u === "DISABLED") return "danger";

  if (
    u.includes("ACTIVE") ||
    u.includes("AVAILABLE")
  ) {
    return "success";
  }
  if (u.includes("MAINTENANCE") || u.includes("RESTRICTED") || u.includes("PENDING")) {
    return "warning";
  }
  if (u.includes("CLOSED") || u.includes("DISABLED")) {
    return "danger";
  }
  if (u.includes("INACTIVE") || u.includes("GRAY")) {
    return "neutral";
  }
  return "neutral";
}

export function StatusBadge({
  children,
  className,
  tone,
}: {
  children: React.ReactNode;
  className?: string;
  tone?: Tone;
}) {
  const t = tone ?? statusToneFromLabel(String(children));
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        toneClass[t],
        className,
      )}
    >
      {children}
    </span>
  );
}

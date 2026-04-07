import { cn } from "@tenant-management/lib/cn";

type Tone = "success" | "warning" | "danger" | "neutral";

const toneClass: Record<Tone, string> = {
  success: "bg-teal-50 text-teal-900",
  warning: "bg-orange-50 text-orange-900",
  danger: "bg-red-50 text-red-900",
  neutral: "bg-stone-100 text-stone-700",
};

export function statusToneFromLabel(label: string): Tone {
  const u = label.toUpperCase();
  if (u.includes("ACTIVE") || u.includes("AVAILABLE")) return "success";
  if (u.includes("MAINTENANCE") || u.includes("RESTRICTED") || u.includes("PENDING")) return "warning";
  if (u.includes("CLOSED") || u.includes("DISABLED") || u.includes("BLACKLISTED") || u.includes("CANCELLED") || u.includes("ENDED")) return "danger";
  if (u.includes("INACTIVE")) return "neutral";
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

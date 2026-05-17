import type { LucideIcon } from "lucide-react";
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Info,
  Loader2,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "../../lib/utils";

export type ToastVariant = "success" | "error" | "warning" | "info" | "default" | "loading";

export type ToastAction = {
  label: string;
  onClick: () => void;
};

export type CustomToastProps = {
  t: string | number;
  variant?: ToastVariant;
  title: string;
  description?: string;
  action?: ToastAction;
  secondaryAction?: ToastAction;
  closable?: boolean;
};

type VariantDef = {
  Icon: LucideIcon;
  spin?: boolean;
  containerClass: string;
  accentClass: string;
  iconClass: string;
};

const variantConfig: Record<ToastVariant, VariantDef> = {
  success: {
    Icon: CheckCircle2,
    containerClass:
      "bg-teal-50 dark:bg-teal-950 border-teal-100 dark:border-teal-900",
    accentClass: "bg-teal-600",
    iconClass: "text-teal-600 dark:text-teal-400",
  },
  error: {
    Icon: XCircle,
    containerClass: "bg-red-50 dark:bg-red-950 border-red-100 dark:border-red-900",
    accentClass: "bg-red-600",
    iconClass: "text-red-600 dark:text-red-400",
  },
  warning: {
    Icon: AlertTriangle,
    containerClass:
      "bg-orange-50 dark:bg-orange-950 border-orange-100 dark:border-orange-900",
    accentClass: "bg-orange-500",
    iconClass: "text-orange-500 dark:text-orange-400",
  },
  info: {
    Icon: Info,
    containerClass:
      "bg-indigo-50 dark:bg-indigo-950 border-indigo-100 dark:border-indigo-900",
    accentClass: "bg-indigo-500",
    iconClass: "text-indigo-500 dark:text-indigo-400",
  },
  default: {
    Icon: Bell,
    containerClass:
      "bg-white dark:bg-stone-800 border-stone-200 dark:border-stone-700",
    accentClass: "bg-[#E7AE59]",
    iconClass: "text-[#E7AE59]",
  },
  loading: {
    Icon: Loader2,
    spin: true,
    containerClass:
      "bg-[#FDF6EB] dark:bg-[#3D2E14] border-[#FAE8C8] dark:border-[#5C4420]",
    accentClass: "bg-[#E7AE59]",
    iconClass: "text-[#E7AE59]",
  },
};

export function CustomToast({
  t,
  variant = "default",
  title,
  description,
  action,
  secondaryAction,
  closable = true,
}: CustomToastProps) {
  const config = variantConfig[variant];
  const { Icon, spin, ...styles } = config;

  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      aria-live={variant === "error" ? "assertive" : "polite"}
      className={cn(
        "relative flex w-[380px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border shadow-md",
        "shadow-black/10 dark:shadow-black/30",
        styles.containerClass,
      )}
    >
      <div className={cn("w-[3px] shrink-0", styles.accentClass)} />

      <div className="flex flex-1 gap-3 p-4">
        <div className={cn("mt-0.5 shrink-0", styles.iconClass)}>
          <Icon size={20} className={spin ? "animate-spin" : undefined} aria-hidden />
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-sm font-medium text-stone-900 dark:text-stone-50">{title}</p>

          {description ? (
            <p className="whitespace-pre-line text-[13px] leading-snug text-stone-500 dark:text-stone-400">
              {description}
            </p>
          ) : null}

          {(action || secondaryAction) && (
            <div className="flex flex-wrap items-center gap-2 pt-2">
              {action ? (
                <button
                  type="button"
                  onClick={() => {
                    action.onClick();
                    toast.dismiss(t);
                  }}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-medium",
                    "bg-[#E7AE59] text-white hover:bg-[#D49A42]",
                    "transition-colors",
                  )}
                >
                  {action.label}
                </button>
              ) : null}
              {secondaryAction ? (
                <button
                  type="button"
                  onClick={() => {
                    secondaryAction.onClick();
                    toast.dismiss(t);
                  }}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-medium",
                    "text-stone-500 dark:text-stone-400",
                    "border border-stone-200 dark:border-stone-600",
                    "hover:bg-stone-100 dark:hover:bg-stone-700",
                    "transition-colors",
                  )}
                >
                  {secondaryAction.label}
                </button>
              ) : null}
            </div>
          )}
        </div>

        {closable && variant !== "loading" ? (
          <button
            type="button"
            onClick={() => toast.dismiss(t)}
            className={cn(
              "shrink-0 self-start rounded-md p-1",
              "text-stone-400 hover:text-stone-600",
              "dark:text-stone-500 dark:hover:text-stone-300",
              "transition-colors",
            )}
            aria-label="Close notification"
          >
            <X size={14} aria-hidden />
          </button>
        ) : null}
      </div>
    </div>
  );
}

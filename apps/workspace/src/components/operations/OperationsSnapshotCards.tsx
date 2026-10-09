import type { LucideIcon } from "lucide-react";
import {
  AlertCircle,
  Calendar,
  Banknote,
  Clock,
  FileText,
  LogIn,
  Receipt,
  Wallet,
} from "lucide-react";
import { cn } from "@repo/ui";
import { WORKSPACE_TILE_CLASS } from "@workspace/components/bento/bento-shared";
import type { WorkspaceCard } from "@workspace/shared/types/workspace-api.types";

type SnapshotDrillDown = "booking" | "rental" | "contract" | "invoice";

type SnapshotTone = "default" | "warning" | "critical";

type SnapshotMeta = {
  code: string;
  title: string;
  caption: string;
  icon: LucideIcon;
  tone: SnapshotTone;
  drillDown: SnapshotDrillDown | null;
};

const PERIOD_METAS: SnapshotMeta[] = [
  {
    code: "dashboard.booking_new_in_period",
    title: "Bookings",
    caption: "New in period",
    icon: Calendar,
    tone: "default",
    drillDown: "booking",
  },
  {
    code: "dashboard.contract_signed_in_period",
    title: "Contracts",
    caption: "Signed in period",
    icon: FileText,
    tone: "default",
    drillDown: "contract",
  },
  {
    code: "dashboard.invoice_issued_in_period",
    title: "Invoices",
    caption: "Issued in period",
    icon: Receipt,
    tone: "default",
    drillDown: "invoice",
  },
  {
    code: "dashboard.invoice_collected_in_period",
    title: "Revenue",
    caption: "Collected in period",
    icon: Wallet,
    tone: "default",
    drillDown: "invoice",
  },
];

const LIVE_METAS: SnapshotMeta[] = [
  {
    code: "dashboard.booking_in_house_now",
    title: "In-house now",
    caption: "Checked in, not out",
    icon: LogIn,
    tone: "default",
    drillDown: "booking",
  },
  {
    code: "dashboard.contract_expiring_soon",
    title: "Contracts expiring soon",
    caption: "Rental & service agreements · 30 days",
    icon: Clock,
    tone: "warning",
    drillDown: "contract",
  },
  {
    code: "dashboard.invoice_overdue",
    title: "Overdue invoices",
    caption: "Past due date",
    icon: AlertCircle,
    tone: "critical",
    drillDown: "invoice",
  },
  {
    code: "dashboard.invoice_outstanding",
    title: "Outstanding",
    caption: "Unpaid invoice balance",
    icon: Banknote,
    tone: "default",
    drillDown: "invoice",
  },
];

const TONE_VALUE_CLASS: Record<SnapshotTone, string> = {
  default: "text-stone-900",
  warning: "text-[var(--status-warning)]",
  critical: "text-[var(--status-critical)]",
};

function formatSnapshotValue(card: WorkspaceCard): string {
  if (card.format === "currency") {
    return new Intl.NumberFormat("th-TH", {
      style: "currency",
      currency: "THB",
      maximumFractionDigits: 2,
    }).format(card.count);
  }
  return card.count.toLocaleString();
}

function SnapshotCard({
  meta,
  card,
  onOpen,
}: {
  meta: SnapshotMeta;
  card: WorkspaceCard;
  onOpen?: (target: SnapshotDrillDown) => void;
}) {
  const Icon = meta.icon;
  const interactive = Boolean(meta.drillDown && onOpen);
  const inner = (
    <div className="flex h-full min-h-0 flex-col gap-3 p-5">
      <div className="flex items-center gap-2.5">
        <span
          className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-stone-100 text-stone-600"
          aria-hidden
        >
          <Icon className="size-4" />
        </span>
        <p className="min-w-0 truncate text-sm font-medium text-stone-700">{meta.title}</p>
      </div>
      <p className={cn("text-3xl font-semibold tracking-tight tabular-nums", TONE_VALUE_CLASS[meta.tone])}>
        {formatSnapshotValue(card)}
      </p>
      <p className="text-[11px] text-stone-400">{meta.caption}</p>
    </div>
  );

  if (interactive && meta.drillDown) {
    return (
      <button
        type="button"
        onClick={() => onOpen?.(meta.drillDown!)}
        className={`${WORKSPACE_TILE_CLASS} min-h-36 text-left transition-shadow hover:shadow-md hover:ring-2 hover:ring-primary/30`}
      >
        {inner}
      </button>
    );
  }

  return <div className={`${WORKSPACE_TILE_CLASS} min-h-36`}>{inner}</div>;
}

function SnapshotRow({
  metas,
  cards,
  onOpen,
}: {
  metas: SnapshotMeta[];
  cards: WorkspaceCard[];
  onOpen?: (target: SnapshotDrillDown) => void;
}) {
  const tiles = metas.flatMap((meta) => {
    const card = cards.find((entry) => entry.permission.code === meta.code);
    if (!card) return [];
    return [{ meta, card }];
  });

  if (tiles.length === 0) return null;

  return (
    <div className="grid auto-rows-fr grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {tiles.map(({ meta, card }) => (
        <SnapshotCard key={meta.code} meta={meta} card={card} onOpen={onOpen} />
      ))}
    </div>
  );
}

export function OperationsSnapshotCards({
  cards,
  onOpen,
}: {
  cards: WorkspaceCard[];
  onOpen?: (target: SnapshotDrillDown) => void;
}) {
  const hasPeriod = PERIOD_METAS.some((meta) => cards.some((card) => card.permission.code === meta.code));
  const hasLive = LIVE_METAS.some((meta) => cards.some((card) => card.permission.code === meta.code));

  if (!hasPeriod && !hasLive) return null;

  return (
    <div className="flex flex-col gap-6">
      {hasPeriod ? <SnapshotRow metas={PERIOD_METAS} cards={cards} onOpen={onOpen} /> : null}

      {hasLive ? (
        <section className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-stone-900">Live status</h2>
            <span className="inline-flex items-center rounded-full bg-[color-mix(in_srgb,var(--status-good)_14%,white)] px-2 py-0.5 text-[10px] font-medium text-[var(--status-good)]">
              Not affected by date range
            </span>
          </div>
          <SnapshotRow metas={LIVE_METAS} cards={cards} onOpen={onOpen} />
        </section>
      ) : null}
    </div>
  );
}

export function hasOperationsSnapshotCards(cards: WorkspaceCard[]): boolean {
  return [...PERIOD_METAS, ...LIVE_METAS].some((meta) =>
    cards.some((card) => card.permission.code === meta.code),
  );
}

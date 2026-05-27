import {
  Checkbox,
  Input,
  Label,
  RadioGroup,
  RadioGroupItem,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui";
import { MousePointer2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { MutableRefObject } from "react";
import type {
  BlockData,
  BlockUnitData,
  UnitStatus,
} from "../floor-plan.types";
import { FloorPlanUnitTypeCombobox } from "./FloorPlanUnitTypeCombobox";
import { cn } from "@property-management/lib/cn";
import {
  hourToMinutePrice,
  minuteToHourPriceWhole,
} from "@property-management/lib/pricing";

/** Hour price as typed in the field → stored price per minute (blur / save unit). Whole baht/hour only. */
function hourDraftToPricePerMinute(draft: string): number {
  const trimmed = draft.trim();
  const n = trimmed === "" ? 0 : Math.max(0, Number.parseFloat(trimmed));
  const hourWhole = Number.isFinite(n) ? Math.round(n) : 0;
  return hourToMinutePrice(hourWhole);
}

function statusLabel(s: UnitStatus): string {
  if (s === "ON_HOLD") return "On hold";
  return s.charAt(0) + s.slice(1).toLowerCase();
}

function toTimeInputValue(v: string | undefined): string {
  if (!v) return "";
  return v.length >= 5 ? v.slice(0, 5) : v;
}

type Props = {
  selectedBlock: BlockData | null;
  selectedGroupBlocks: BlockData[];
  /** Multiple blocks share the same code → one unit; type/status come from the server row. */
  lockTypeAndStatus: boolean;
  form: BlockUnitData;
  updateGroupUnitData: (patch: Partial<BlockUnitData>) => void;
  /** When set, resolves current price-per-minute from the hour-price draft (for Save unit without blur). */
  hourPriceDraftCommitRef?: MutableRefObject<(() => number) | null>;
  promoHourPriceDraftCommitRef?: MutableRefObject<(() => number) | null>;
};

export function FloorPlanSelectedUnitForm({
  selectedBlock,
  selectedGroupBlocks,
  lockTypeAndStatus,
  form,
  updateGroupUnitData,
  hourPriceDraftCommitRef,
  promoHourPriceDraftCommitRef,
}: Props) {
  const [hourPriceDraft, setHourPriceDraft] = useState("");
  const [promoHourPriceDraft, setPromoHourPriceDraft] = useState("");

  const selectionSyncKey = selectedBlock
    ? selectedGroupBlocks.map((b) => b.block_id).sort().join("|")
    : "";

  useEffect(() => {
    if (!selectedBlock) return;
    setHourPriceDraft(
      form.price_per_minute != null && Number.isFinite(form.price_per_minute)
        ? String(minuteToHourPriceWhole(form.price_per_minute))
        : "",
    );
  }, [selectionSyncKey, form.price_per_minute, selectedBlock]);

  useEffect(() => {
    if (!selectedBlock) return;
    setPromoHourPriceDraft(
      form.promo_price_per_minute != null &&
        form.promo_price_per_minute > 0 &&
        Number.isFinite(form.promo_price_per_minute)
        ? String(minuteToHourPriceWhole(form.promo_price_per_minute))
        : "",
    );
  }, [selectionSyncKey, form.promo_price_per_minute, selectedBlock]);

  useEffect(() => {
    if (!hourPriceDraftCommitRef) return;
    if (!selectedBlock) {
      hourPriceDraftCommitRef.current = null;
      return;
    }
    hourPriceDraftCommitRef.current = () => hourDraftToPricePerMinute(hourPriceDraft);
    return () => {
      hourPriceDraftCommitRef.current = null;
    };
  }, [hourPriceDraft, hourPriceDraftCommitRef, selectedBlock]);

  useEffect(() => {
    if (!promoHourPriceDraftCommitRef) return;
    if (!selectedBlock) {
      promoHourPriceDraftCommitRef.current = null;
      return;
    }
    promoHourPriceDraftCommitRef.current = () =>
      hourDraftToPricePerMinute(promoHourPriceDraft);
    return () => {
      promoHourPriceDraftCommitRef.current = null;
    };
  }, [promoHourPriceDraft, promoHourPriceDraftCommitRef, selectedBlock]);

  const commitHourPriceDraft = useCallback(() => {
    const ppm = hourDraftToPricePerMinute(hourPriceDraft);
    updateGroupUnitData({ price_per_minute: ppm });
    setHourPriceDraft(String(minuteToHourPriceWhole(ppm)));
  }, [hourPriceDraft, updateGroupUnitData]);

  const commitPromoHourPriceDraft = useCallback(() => {
    const ppm = hourDraftToPricePerMinute(promoHourPriceDraft);
    updateGroupUnitData({ promo_price_per_minute: ppm });
    setPromoHourPriceDraft(
      ppm > 0 ? String(minuteToHourPriceWhole(ppm)) : "",
    );
  }, [promoHourPriceDraft, updateGroupUnitData]);

  if (!selectedBlock) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 px-4 py-12 text-center">
        <div className="flex size-12 items-center justify-center rounded-xl bg-stone-100">
          <MousePointer2 className="size-5 text-stone-400" />
        </div>
        <div>
          <p className="text-sm font-medium text-stone-700">
            No block selected
          </p>
          <p className="mt-1 text-xs text-stone-400">
            Click a block to edit, or drag blocks to move them. Use{" "}
            <kbd className="rounded border border-stone-200 bg-stone-50 px-1 py-0.5 font-mono text-[10px]">
              R
            </kbd>{" "}
            to draw a new one.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-0">
      <div className="space-y-3 px-4 py-4">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-stone-400">
          Identity
        </p>
        <div className="space-y-1">
          <Label htmlFor="fp-code" className="text-xs">
            Code
          </Label>
          <Input
            id="fp-code"
            value={form.code}
            placeholder="e.g. 3A-01"
            onChange={(e) => updateGroupUnitData({ code: e.target.value })}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="fp-name" className="text-xs">
            Name
          </Label>
          <Input
            id="fp-name"
            value={form.name}
            placeholder="e.g. Corner Desk"
            onChange={(e) => updateGroupUnitData({ name: e.target.value })}
          />
        </div>
      </div>

      <div className="mx-4 border-t border-stone-100" />

      <div className="space-y-3 px-4 py-4">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-stone-400">
          Classification
        </p>
        <div className="space-y-1">
          <Label className="text-xs">Unit type</Label>
          <FloorPlanUnitTypeCombobox
            value={form.unitTypeId}
            displayName={form.unitTypeName}
            displayColor={form.unitTypeColor}
            disabled={lockTypeAndStatus}
            onSelect={(u) =>
              updateGroupUnitData({
                unitTypeId: u.id,
                unitTypeName: u.type,
                unitTypeColor: u.color,
                type: undefined,
              })
            }
          />
          {lockTypeAndStatus ? (
            <p className="text-[11px] text-stone-500">
              Same code on multiple blocks shares one unit — type and status can
              only be changed when a single block uses this code.
            </p>
          ) : null}
        </div>
        <div className="space-y-1">
          <Label htmlFor="fp-cap" className="text-xs">
            Capacity
          </Label>
          <Input
            id="fp-cap"
            type="number"
            min={1}
            value={form.capacity}
            onChange={(e) =>
              updateGroupUnitData({
                capacity: Math.max(1, Number(e.target.value) || 1),
              })
            }
          />
        </div>
      </div>

      <div className="mx-4 border-t border-stone-100" />

      <div className="space-y-3 px-4 py-4">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-stone-400">
          Options
        </p>
        <div className="space-y-1">
          <Label className="text-xs">Status</Label>
          <Select
            value={form.status}
            disabled={lockTypeAndStatus}
            onValueChange={(v) =>
              updateGroupUnitData({ status: v as UnitStatus })
            }
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(["AVAILABLE", "ON_HOLD", "OCCUPIED", "MAINTENANCE", "DISABLED"] as const).map((s) => (
                <SelectItem key={s} value={s}>
                  <div className="flex items-center gap-2">
                    <span
                      className={cn("inline-block size-2 rounded-full", {
                        "bg-teal-500": s === "AVAILABLE",
                        "bg-amber-500": s === "ON_HOLD",
                        "bg-sky-600": s === "OCCUPIED",
                        "bg-orange-500": s === "MAINTENANCE",
                        "bg-red-500": s === "DISABLED",
                      })}
                    />
                    {statusLabel(s)}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2 pt-1">
          <Label className="text-sm font-normal text-stone-700">
            Is this unit a facility area?
          </Label>
          <RadioGroup
            value={form.is_facility ? "yes" : "no"}
            onValueChange={(value) =>
              updateGroupUnitData({
                is_facility: value === "yes",
                ...(value === "yes" ? { bookable: false, rentable: false } : {}),
              })
            }
            className="flex flex-row flex-wrap gap-4"
          >
            <div className="flex items-center gap-2">
              <RadioGroupItem value="yes" id="fp-facility-yes" />
              <Label
                htmlFor="fp-facility-yes"
                className="cursor-pointer font-normal text-sm text-stone-700"
              >
                Yes
              </Label>
            </div>
            <div className="flex items-center gap-2">
              <RadioGroupItem value="no" id="fp-facility-no" />
              <Label
                htmlFor="fp-facility-no"
                className="cursor-pointer font-normal text-sm text-stone-700"
              >
                No
              </Label>
            </div>
          </RadioGroup>
        </div>
        {!form.is_facility ? (
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-2.5">
              <Checkbox
                id="fp-bookable"
                checked={form.bookable}
                onCheckedChange={(v) =>
                  updateGroupUnitData({ bookable: v === true })
                }
              />
              <Label
                htmlFor="fp-bookable"
                className="cursor-pointer font-normal text-sm text-stone-700"
              >
                Bookable
              </Label>
            </div>
            <div className="flex items-center gap-2.5">
              <Checkbox
                id="fp-rentable"
                checked={form.rentable}
                onCheckedChange={(v) =>
                  updateGroupUnitData({ rentable: v === true })
                }
              />
              <Label
                htmlFor="fp-rentable"
                className="cursor-pointer font-normal text-sm text-stone-700"
              >
                Rentable
              </Label>
            </div>
          </div>
        ) : (
          <p className="text-[11px] text-stone-500">
            Facility areas are not bookable or rentable as regular units.
          </p>
        )}
        {!form.is_facility ? (
          <div className="flex items-start gap-2.5 border-t border-stone-100 pt-3">
            <Checkbox
              id="fp-need-approval"
              checked={form.need_approval}
              onCheckedChange={(v) =>
                updateGroupUnitData({ need_approval: v === true })
              }
              className="mt-0.5"
            />
            <div className="min-w-0 space-y-1">
              <Label
                htmlFor="fp-need-approval"
                className="cursor-pointer text-sm font-normal text-stone-700"
              >
                Require admin approval for customer bookings
              </Label>
              <p className="text-[11px] leading-snug text-stone-500">
                If unchecked, bookings are approved immediately and a tax invoice is generated. Customers need a
                complete billing profile (13-digit tax ID, address) or the booking will be rejected.
              </p>
            </div>
          </div>
        ) : null}
        {!form.is_facility && form.rentable ? (
          <div className="space-y-3 border-t border-stone-100 pt-3">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-stone-400">
              Virtual office
            </p>
            <div className="space-y-2">
              <Label className="text-sm font-normal text-stone-700">
                Is this a virtual office unit?
              </Label>
              <RadioGroup
                value={form.virtual_office ? "yes" : "no"}
                onValueChange={(value) =>
                  updateGroupUnitData({
                    virtual_office: value === "yes",
                    ...(value !== "yes" ? { virtual_office_max_slots: undefined } : {}),
                  })
                }
                className="flex flex-row flex-wrap gap-4"
              >
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="yes" id="fp-virtual-office-yes" />
                  <Label htmlFor="fp-virtual-office-yes" className="cursor-pointer font-normal text-sm">
                    Yes
                  </Label>
                </div>
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="no" id="fp-virtual-office-no" />
                  <Label htmlFor="fp-virtual-office-no" className="cursor-pointer font-normal text-sm">
                    No
                  </Label>
                </div>
              </RadioGroup>
            </div>
            {form.virtual_office ? (
              <div className="space-y-1">
                <Label htmlFor="fp-virtual-office-max" className="text-xs">
                  Maximum virtual addresses (slots)
                </Label>
                <Input
                  id="fp-virtual-office-max"
                  type="number"
                  min={1}
                  step={1}
                  placeholder="e.g. 50"
                  value={form.virtual_office_max_slots ?? ""}
                  onChange={(e) => {
                    const raw = e.target.value;
                    updateGroupUnitData({
                      virtual_office_max_slots:
                        raw === "" ? undefined : Math.max(1, Math.floor(Number(raw) || 0)),
                    });
                  }}
                />
              </div>
            ) : null}
          </div>
        ) : null}
        {!form.is_facility && form.rentable ? (
          <div className="space-y-3 border-t border-stone-100 pt-3">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-stone-400">
              Rental pricing
            </p>
            <div className="grid gap-2">
              <div className="space-y-1">
                <Label htmlFor="fp-price-per-month" className="text-xs">
                  Price per month (THB)
                </Label>
                <Input
                  id="fp-price-per-month"
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="Optional"
                  value={form.price_per_month ?? ""}
                  onChange={(e) => {
                    const raw = e.target.value;
                    updateGroupUnitData({
                      price_per_month:
                        raw === "" ? undefined : Math.max(0, Number(raw) || 0),
                    });
                  }}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="fp-price-per-year" className="text-xs">
                  Price per year (THB)
                </Label>
                <Input
                  id="fp-price-per-year"
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="Optional"
                  value={form.price_per_year ?? ""}
                  onChange={(e) => {
                    const raw = e.target.value;
                    updateGroupUnitData({
                      price_per_year:
                        raw === "" ? undefined : Math.max(0, Number(raw) || 0),
                    });
                  }}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="fp-deposit-per-day" className="text-xs">
                  Holding Deposit price per day (THB)
                </Label>
                <Input
                  id="fp-deposit-per-day"
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="Optional"
                  value={form.deposit_price_per_day ?? ""}
                  onChange={(e) => {
                    const raw = e.target.value;
                    updateGroupUnitData({
                      deposit_price_per_day:
                        raw === "" ? undefined : Math.max(0, Number(raw) || 0),
                    });
                  }}
                />
              </div>
            </div>
          </div>
        ) : null}
      </div>

      {!form.is_facility && form.bookable ? (
        <>
          <div className="mx-4 border-t border-stone-100" />
          <div className="space-y-3 px-4 py-4">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-stone-400">
              Hourly booking
            </p>
            <div className="space-y-1">
              <Label htmlFor="fp-price-per-hour" className="text-xs">
                Price per hour
              </Label>
              <Input
                id="fp-price-per-hour"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={hourPriceDraft}
                onChange={(e) => setHourPriceDraft(e.target.value)}
                onBlur={() => commitHourPriceDraft()}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="fp-promo-price-per-hour" className="text-xs">
                Promo price per hour
              </Label>
              <Input
                id="fp-promo-price-per-hour"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="Optional"
                value={promoHourPriceDraft}
                onChange={(e) => setPromoHourPriceDraft(e.target.value)}
                onBlur={() => commitPromoHourPriceDraft()}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="fp-min-res-hours" className="text-xs">
                Minimum reservation time (hours)
              </Label>
              <Input
                id="fp-min-res-hours"
                type="number"
                min={0}
                step="0.25"
                value={form.minimum_reservation_time_hours ?? ""}
                onChange={(e) => {
                  const raw = e.target.value;
                  updateGroupUnitData({
                    minimum_reservation_time_hours:
                      raw === "" ? undefined : Math.max(0, Number(raw) || 0),
                  });
                }}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="fp-available-from" className="text-xs">
                Available from
              </Label>
              <Input
                id="fp-available-from"
                type="time"
                value={toTimeInputValue(form.available_from_time)}
                onChange={(e) =>
                  updateGroupUnitData({
                    available_from_time: e.target.value,
                  })
                }
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="fp-available-to" className="text-xs">
                Available to
              </Label>
              <Input
                id="fp-available-to"
                type="time"
                value={toTimeInputValue(form.available_to_time)}
                onChange={(e) =>
                  updateGroupUnitData({
                    available_to_time: e.target.value,
                  })
                }
              />
            </div>
          </div>
        </>
      ) : null}

      <div className="mx-4 border-t border-stone-100" />

      <div className="space-y-2 px-4 py-4">
        <p className="text-[10px] font-semibold uppercase tracking-widest text-stone-400">
          Dimensions
        </p>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg bg-stone-50 px-3 py-2">
            <p className="text-[10px] text-stone-400">Blocks</p>
            <p className="text-sm font-medium text-stone-800">
              {selectedGroupBlocks.length}
            </p>
          </div>
          <div className="rounded-lg bg-stone-50 px-3 py-2">
            <p className="text-[10px] text-stone-400">Total area</p>
            <p className="text-sm font-medium text-stone-800">
              {selectedGroupBlocks
                .reduce((a, b) => a + b.width_m * b.length_m, 0)
                .toFixed(1)}{" "}
              sqm
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

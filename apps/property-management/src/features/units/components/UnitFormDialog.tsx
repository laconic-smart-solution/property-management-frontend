import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormSelect,
  type FormSelectOption,
  FormMessage,
  FormTextInput,
  FormCheckbox,
  Input,
  Label,
  RadioGroup,
  RadioGroupItem,
} from "@repo/ui";
import { useEffect, useMemo } from "react";
import {
  useForm,
  useWatch,
  type Resolver,
  type UseFormReturn,
} from "react-hook-form";
import { AppDialog, DialogActions } from "@property-management/components/AppDialog";
import {
  unitFormSchemaWithVirtualOffice,
  type UnitFormValues,
} from "@property-management/features/units/schemas/unit-form.schema";
import {
  hourToMinutePrice,
  minuteToHourPriceWhole,
} from "@property-management/lib/pricing";
import type { z } from "zod";
import {
  usePrtyDayPassPackages,
  useReplacePrtyDayPassPackages,
} from "@property-management/shared/queries/prty-day-pass-package.query";
import { useUpdatePrtyUnit } from "@property-management/shared/queries/prty-unit.query";
import { usePrtyUnitTypes } from "@property-management/shared/queries/prty-unit-type.query";
import type { PrtyUnitDto } from "@property-management/shared/types/prty-api.types";
import { formatStatusLabel } from "@property-management/components/StatusBadge";

export const UNIT_FORM_ID = "prty-unit-form";

function optionalMoneyToForm(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value) || value <= 0) return "";
  return String(value);
}

const STATUS_OPTIONS = ["AVAILABLE", "ON_HOLD", "OCCUPIED", "MAINTENANCE", "DISABLED"].map((s) => ({
  value: s,
  label: formatStatusLabel(s),
}));

const DEFAULT_STANDARD = {
  startTime: "09:00",
  endTime: "18:00",
  price: "349",
} as const;

const DEFAULT_EXTENDED = {
  startTime: "09:00",
  endTime: "22:00",
  price: "460",
} as const;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  floorId: number;
  /** Create units from the floor plan canvas; this dialog only edits existing units. */
  editing: PrtyUnitDto | null;
};

export function UnitFormDialog({ open, onOpenChange, floorId, editing }: Props) {
  const update = useUpdatePrtyUnit();
  const replacePackages = useReplacePrtyDayPassPackages();
  const unitTypes = usePrtyUnitTypes({ enabled: open });
  const dayPassPackagesQuery = usePrtyDayPassPackages(editing?.id, {
    enabled: open && editing?.id != null,
  });

  const typeOptions: FormSelectOption[] = useMemo(() => {
    return (unitTypes.data ?? [])
      .filter((t) => t.id != null)
      .map((t) => ({
        value: String(t.id),
        label: t.type ?? `Type #${t.id}`,
      }));
  }, [unitTypes.data]);

  function toTimeInputValue(v: string | undefined): string {
    if (!v) return "";
    return v.length >= 5 ? v.slice(0, 5) : v;
  }

  const form = useForm<z.input<typeof unitFormSchemaWithVirtualOffice>, unknown, UnitFormValues>({
    resolver: zodResolver(unitFormSchemaWithVirtualOffice) as Resolver<
      z.input<typeof unitFormSchemaWithVirtualOffice>,
      unknown,
      UnitFormValues
    >,
    defaultValues: {
      code: "",
      name: "",
      unitTypeId: 1,
      capacity: "1",
      totalAreaSqm: "10",
      pricePerHour: "0",
      promoPricePerHour: "",
      minimumReservationTimeHours: "",
      availableFromTime: "",
      availableToTime: "",
      bookable: true,
      rentable: false,
      virtualOffice: false,
      virtualOfficeMaxSlots: "",
      pricePerMonth: "",
      pricePerYear: "",
      pricePerDay: "",
      depositPricePerDay: "",
      facility: false,
      needApproval: true,
      isDayPass: false,
      standardDayPassPackageId: null,
      extendedDayPassPackageId: null,
      standardDayPassStartTime: DEFAULT_STANDARD.startTime,
      standardDayPassEndTime: DEFAULT_STANDARD.endTime,
      standardDayPassPrice: DEFAULT_STANDARD.price,
      extendedDayPassStartTime: DEFAULT_EXTENDED.startTime,
      extendedDayPassEndTime: DEFAULT_EXTENDED.endTime,
      extendedDayPassPrice: DEFAULT_EXTENDED.price,
      status: "AVAILABLE",
    },
  });

  useEffect(() => {
    if (!open) return;
    const firstTypeId = typeOptions[0] ? Number(typeOptions[0].value) : 1;
    if (editing && editing.id != null) {
      form.reset({
        code: editing.code ?? "",
        name: editing.name ?? "",
        unitTypeId:
          editing.unitTypeId != null && editing.unitTypeId > 0
            ? editing.unitTypeId
            : firstTypeId,
        capacity: String(editing.capacity ?? 0),
        totalAreaSqm: String(editing.totalAreaSqm ?? 0),
        pricePerHour: String(minuteToHourPriceWhole(editing.pricePerMinute)),
        promoPricePerHour:
          editing.promoPrice != null && editing.promoPrice > 0
            ? String(minuteToHourPriceWhole(editing.promoPrice))
            : "",
        minimumReservationTimeHours:
          editing.minimumReservationTimeHours != null
            ? String(editing.minimumReservationTimeHours)
            : "",
        availableFromTime: toTimeInputValue(editing.availableFromTime),
        availableToTime: toTimeInputValue(editing.availableToTime),
        bookable: editing.bookable ?? false,
        rentable: editing.rentable ?? false,
        virtualOffice: editing.virtualOffice ?? false,
        virtualOfficeMaxSlots:
          editing.virtualOfficeMaxSlots != null && editing.virtualOfficeMaxSlots > 0
            ? String(editing.virtualOfficeMaxSlots)
            : "",
        pricePerMonth: optionalMoneyToForm(editing.pricePerMonth),
        pricePerYear: optionalMoneyToForm(editing.pricePerYear),
        pricePerDay: optionalMoneyToForm(editing.pricePerDay),
        depositPricePerDay: optionalMoneyToForm(editing.depositPricePerDay),
        facility: editing.facility ?? false,
        needApproval: editing.needApproval ?? true,
        isDayPass: Boolean(editing.isDayPass),
        standardDayPassPackageId: null,
        extendedDayPassPackageId: null,
        standardDayPassStartTime: DEFAULT_STANDARD.startTime,
        standardDayPassEndTime: DEFAULT_STANDARD.endTime,
        standardDayPassPrice: DEFAULT_STANDARD.price,
        extendedDayPassStartTime: DEFAULT_EXTENDED.startTime,
        extendedDayPassEndTime: DEFAULT_EXTENDED.endTime,
        extendedDayPassPrice: DEFAULT_EXTENDED.price,
        status: (editing.status as UnitFormValues["status"]) ?? "AVAILABLE",
      });
      return;
    }
    form.reset({
      code: "",
      name: "",
      unitTypeId: firstTypeId,
      capacity: "1",
      totalAreaSqm: "10",
      pricePerHour: "0",
      promoPricePerHour: "",
      minimumReservationTimeHours: "",
      availableFromTime: "",
      availableToTime: "",
      bookable: true,
      rentable: false,
      virtualOffice: false,
      virtualOfficeMaxSlots: "",
      pricePerMonth: "",
      pricePerYear: "",
      pricePerDay: "",
      depositPricePerDay: "",
      facility: false,
      needApproval: true,
      isDayPass: false,
      standardDayPassPackageId: null,
      extendedDayPassPackageId: null,
      standardDayPassStartTime: DEFAULT_STANDARD.startTime,
      standardDayPassEndTime: DEFAULT_STANDARD.endTime,
      standardDayPassPrice: DEFAULT_STANDARD.price,
      extendedDayPassStartTime: DEFAULT_EXTENDED.startTime,
      extendedDayPassEndTime: DEFAULT_EXTENDED.endTime,
      extendedDayPassPrice: DEFAULT_EXTENDED.price,
      status: "AVAILABLE",
    });
  }, [open, editing, form, typeOptions]);

  useEffect(() => {
    if (!open || !editing?.id || dayPassPackagesQuery.isLoading) return;
    const packages = dayPassPackagesQuery.data ?? [];
    if (packages.length === 0) return;

    const sorted = [...packages].sort(
      (a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99),
    );
    const standard =
      sorted.find((p) => /standard/i.test(p.packageName)) ?? sorted[0];
    const extended =
      sorted.find((p) => /extended/i.test(p.packageName)) ??
      sorted.find((p) => p.id !== standard?.id) ??
      sorted[1];

    if (standard) {
      form.setValue("standardDayPassPackageId", standard.id ?? null);
      form.setValue(
        "standardDayPassStartTime",
        toTimeInputValue(standard.startTime) || DEFAULT_STANDARD.startTime,
      );
      form.setValue(
        "standardDayPassEndTime",
        toTimeInputValue(standard.endTime) || DEFAULT_STANDARD.endTime,
      );
      form.setValue(
        "standardDayPassPrice",
        standard.price != null ? String(standard.price) : DEFAULT_STANDARD.price,
      );
    }
    if (extended) {
      form.setValue("extendedDayPassPackageId", extended.id ?? null);
      form.setValue(
        "extendedDayPassStartTime",
        toTimeInputValue(extended.startTime) || DEFAULT_EXTENDED.startTime,
      );
      form.setValue(
        "extendedDayPassEndTime",
        toTimeInputValue(extended.endTime) || DEFAULT_EXTENDED.endTime,
      );
      form.setValue(
        "extendedDayPassPrice",
        extended.price != null ? String(extended.price) : DEFAULT_EXTENDED.price,
      );
    }
  }, [
    open,
    editing?.id,
    dayPassPackagesQuery.data,
    dayPassPackagesQuery.isLoading,
    form,
  ]);

  const isBookable = useWatch({ control: form.control, name: "bookable" });
  const isRentable = useWatch({ control: form.control, name: "rentable" });
  const isVirtualOffice = useWatch({ control: form.control, name: "virtualOffice" });
  const isFacility = useWatch({ control: form.control, name: "facility" });
  const isDayPass = useWatch({ control: form.control, name: "isDayPass" });

  useEffect(() => {
    if (isFacility === true) {
      form.setValue("bookable", false);
      form.setValue("rentable", false);
      form.setValue("virtualOffice", false);
      form.setValue("isDayPass", false);
    }
  }, [isFacility, form]);
  useEffect(() => {
    if (isRentable !== true) {
      form.setValue("virtualOffice", false);
      form.setValue("virtualOfficeMaxSlots", "");
    }
  }, [isRentable, form]);
  useEffect(() => {
    if (isVirtualOffice !== true) {
      form.setValue("virtualOfficeMaxSlots", "");
    }
  }, [isVirtualOffice, form]);
  useEffect(() => {
    if (isDayPass === true) {
      form.setValue("bookable", true);
    }
  }, [isDayPass, form]);

  const saving = update.isPending || replacePackages.isPending;

  const formForFields = form as unknown as UseFormReturn<
    z.input<typeof unitFormSchemaWithVirtualOffice>
  >;

  async function onSubmit(values: UnitFormValues) {
    if (editing?.id == null) return;
    const body = {
      code: values.code.trim(),
      name: values.name.trim(),
      layout: editing.layout,
      unitTypeId: values.unitTypeId,
      capacity: values.capacity,
      totalAreaSqm: values.totalAreaSqm,
      pricePerMinute: hourToMinutePrice(values.pricePerHour),
      promoPrice:
        values.promoPricePerHour != null && values.promoPricePerHour > 0
          ? hourToMinutePrice(values.promoPricePerHour)
          : null,
      minimumReservationTimeHours: values.minimumReservationTimeHours,
      availableFromTime: values.availableFromTime || undefined,
      availableToTime: values.availableToTime || undefined,
      reservable: false,
      bookable: values.facility ? false : values.bookable,
      rentable: values.facility ? false : values.rentable,
      virtualOffice:
        !values.facility && values.rentable && values.virtualOffice ? true : false,
      virtualOfficeMaxSlots:
        !values.facility && values.rentable && values.virtualOffice
          ? (values.virtualOfficeMaxSlots ?? null)
          : null,
      pricePerMonth: values.pricePerMonth ?? null,
      pricePerYear: values.pricePerYear ?? null,
      pricePerDay: values.pricePerDay ?? null,
      depositPricePerDay: values.depositPricePerDay ?? null,
      needApproval: values.needApproval,
      facility: values.facility,
      isDayPass: values.facility ? false : values.isDayPass,
      status: values.status,
    };
    await update.mutateAsync({
      id: editing.id,
      body: { floorId: editing.floorId ?? floorId, ...body },
    });

    if (!values.facility && values.isDayPass) {
      await replacePackages.mutateAsync({
        unitId: editing.id,
        body: {
          packages: [
            {
              id: values.standardDayPassPackageId ?? undefined,
              packageName: "Standard Day Pass",
              startTime: values.standardDayPassStartTime || DEFAULT_STANDARD.startTime,
              endTime: values.standardDayPassEndTime || DEFAULT_STANDARD.endTime,
              price: values.standardDayPassPrice ?? 0,
              isActive: true,
              sortOrder: 1,
            },
            {
              id: values.extendedDayPassPackageId ?? undefined,
              packageName: "Extended Day Pass",
              startTime: values.extendedDayPassStartTime || DEFAULT_EXTENDED.startTime,
              endTime: values.extendedDayPassEndTime || DEFAULT_EXTENDED.endTime,
              price: values.extendedDayPassPrice ?? 0,
              isActive: true,
              sortOrder: 2,
            },
          ],
        },
      });
    } else {
      await replacePackages.mutateAsync({
        unitId: editing.id,
        body: { packages: [] },
      });
    }

    onOpenChange(false);
  }

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Edit unit"
      footer={
        <DialogActions
          submitFormId={UNIT_FORM_ID}
          onCancel={() => onOpenChange(false)}
          saveLabel="Save changes"
          saving={saving}
        />
      }
    >
      <Form {...formForFields}>
        <form
          id={UNIT_FORM_ID}
          className="grid gap-4"
          onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}
        >
          <FormTextInput form={formForFields} name="code" label="Code" required />
          <FormTextInput form={formForFields} name="name" label="Name" required />
          <FormSelect
            form={formForFields}
            name="unitTypeId"
            label="Unit type"
            required
            valueType="number"
            placeholder={unitTypes.isPending ? "Loading…" : "Select type"}
            options={typeOptions}
            disabled={unitTypes.isPending || typeOptions.length === 0}
          />
          {typeOptions.length === 0 && !unitTypes.isPending ? (
            <p className="text-xs text-amber-700">
              No unit types exist yet. Add types from the floor plan editor (Manage unit
              types).
            </p>
          ) : null}
          <FormTextInput
            form={formForFields}
            name="capacity"
            label="Capacity"
            required
            type="number"
          />
          <FormTextInput
            form={formForFields}
            name="totalAreaSqm"
            label="Area (sqm)"
            required
            type="number"
          />
          <div className="space-y-3">
            <p className="text-muted-foreground text-xs font-semibold uppercase tracking-wider">
              Options
            </p>
            <FormSelect
              form={formForFields}
              name="status"
              label="Status"
              required
              options={STATUS_OPTIONS}
            />
            <FormField
              control={formForFields.control}
              name="facility"
              render={({ field }) => (
                <FormItem className="space-y-2">
                  <FormLabel className="font-normal leading-snug">
                    Is this unit a facility area?
                  </FormLabel>
                  <FormControl>
                    <RadioGroup
                      value={field.value ? "yes" : "no"}
                      onValueChange={(v) => field.onChange(v === "yes")}
                      className="flex flex-row flex-wrap gap-4"
                    >
                      <div className="flex items-center gap-2">
                        <RadioGroupItem value="yes" id="unit-facility-yes" />
                        <Label
                          htmlFor="unit-facility-yes"
                          className="cursor-pointer font-normal"
                        >
                          Yes
                        </Label>
                      </div>
                      <div className="flex items-center gap-2">
                        <RadioGroupItem value="no" id="unit-facility-no" />
                        <Label
                          htmlFor="unit-facility-no"
                          className="cursor-pointer font-normal"
                        >
                          No
                        </Label>
                      </div>
                    </RadioGroup>
                  </FormControl>
                </FormItem>
              )}
            />
            {isFacility !== true ? (
              <div className="flex flex-col gap-2">
                <FormCheckbox form={formForFields} name="bookable" label="Bookable" />
                <FormCheckbox form={formForFields} name="rentable" label="Rentable" />
                <FormCheckbox
                  form={formForFields}
                  name="isDayPass"
                  label="Is Day Pass?"
                  description="When enabled, bookings use Standard / Extended day-pass packages instead of hourly slots."
                />
              </div>
            ) : (
              <p className="text-muted-foreground text-xs">
                Facility areas are not bookable or rentable as regular units.
              </p>
            )}
            <FormCheckbox
              form={formForFields}
              name="needApproval"
              label="Require admin approval for customer bookings"
              description="If unchecked, bookings are approved immediately and a tax invoice is generated. Customers must have a complete billing profile (tax ID, address) or booking will fail."
            />
          </div>
          {isFacility !== true && isDayPass === true ? (
            <div className="space-y-3 border-t pt-4">
              <p className="text-sm font-medium">Day Pass packages</p>
              <p className="text-muted-foreground text-xs">
                These packages appear on the booking schedule step and set the time window
                and amount per person.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-3 rounded-lg border p-3">
                  <p className="text-sm font-medium">Standard Day Pass</p>
                  <FormTextInput
                    form={formForFields}
                    name="standardDayPassStartTime"
                    label="Start time"
                    required
                    type="time"
                  />
                  <FormTextInput
                    form={formForFields}
                    name="standardDayPassEndTime"
                    label="End time"
                    required
                    type="time"
                  />
                  <FormTextInput
                    form={formForFields}
                    name="standardDayPassPrice"
                    label="Price / person (THB)"
                    required
                    type="number"
                  />
                </div>
                <div className="space-y-3 rounded-lg border p-3">
                  <p className="text-sm font-medium">Extended Day Pass</p>
                  <FormTextInput
                    form={formForFields}
                    name="extendedDayPassStartTime"
                    label="Start time"
                    required
                    type="time"
                  />
                  <FormTextInput
                    form={formForFields}
                    name="extendedDayPassEndTime"
                    label="End time"
                    required
                    type="time"
                  />
                  <FormTextInput
                    form={formForFields}
                    name="extendedDayPassPrice"
                    label="Price / person (THB)"
                    required
                    type="number"
                  />
                </div>
              </div>
            </div>
          ) : null}
          {isFacility !== true && isBookable === true && isDayPass !== true ? (
            <div className="space-y-3 border-t pt-4">
              <p className="text-sm font-medium">Hourly booking</p>
              <FormTextInput
                form={formForFields}
                name="pricePerHour"
                label="Price per hour"
                required
                type="number"
              />
              <FormTextInput
                form={formForFields}
                name="promoPricePerHour"
                label="Promo price per hour"
                type="number"
              />
              <FormTextInput
                form={formForFields}
                name="minimumReservationTimeHours"
                label="Minimum reservation time (hours)"
                type="number"
              />
              <FormTextInput
                form={formForFields}
                name="availableFromTime"
                label="Available from"
                type="time"
              />
              <FormTextInput
                form={formForFields}
                name="availableToTime"
                label="Available to"
                type="time"
              />
            </div>
          ) : null}
          {isFacility !== true && isRentable === true ? (
            <div className="space-y-3 border-t pt-4">
              <p className="text-sm font-medium">Virtual office</p>
              <FormField
                control={formForFields.control}
                name="virtualOffice"
                render={({ field }) => (
                  <FormItem className="space-y-2">
                    <FormLabel className="font-normal leading-snug">
                      Is this a virtual office unit?
                    </FormLabel>
                    <FormControl>
                      <RadioGroup
                        value={field.value ? "yes" : "no"}
                        onValueChange={(v) => field.onChange(v === "yes")}
                        className="flex flex-row flex-wrap gap-4"
                      >
                        <div className="flex items-center gap-2">
                          <RadioGroupItem value="yes" id="unit-virtual-office-yes" />
                          <Label
                            htmlFor="unit-virtual-office-yes"
                            className="cursor-pointer font-normal"
                          >
                            Yes
                          </Label>
                        </div>
                        <div className="flex items-center gap-2">
                          <RadioGroupItem value="no" id="unit-virtual-office-no" />
                          <Label
                            htmlFor="unit-virtual-office-no"
                            className="cursor-pointer font-normal"
                          >
                            No
                          </Label>
                        </div>
                      </RadioGroup>
                    </FormControl>
                  </FormItem>
                )}
              />
              {isVirtualOffice === true ? (
                <>
                  <FormTextInput
                    form={formForFields}
                    name="virtualOfficeMaxSlots"
                    label="Maximum virtual addresses (slots)"
                    required
                    type="number"
                  />
                  <p className="text-muted-foreground text-xs">
                    How many customers can hold or rent this unit at the same time.
                  </p>
                </>
              ) : null}
            </div>
          ) : null}
          {isFacility !== true && isRentable === true ? (
            <div className="space-y-3 border-t pt-4">
              <p className="text-sm font-medium">Rental pricing</p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <FormField
                  control={formForFields.control}
                  name="pricePerMonth"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Price per month (THB)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          step="0.01"
                          placeholder="Optional"
                          {...field}
                          value={field.value ?? ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={formForFields.control}
                  name="pricePerYear"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Price per year (THB)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          step="0.01"
                          placeholder="Optional"
                          {...field}
                          value={field.value ?? ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={formForFields.control}
                  name="pricePerDay"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Price per day (THB)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          step="0.01"
                          placeholder="Optional"
                          {...field}
                          value={field.value ?? ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={formForFields.control}
                  name="depositPricePerDay"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Holding Deposit price per day (THB)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          min={0}
                          step="0.01"
                          placeholder="Optional"
                          {...field}
                          value={field.value ?? ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>
          ) : null}
        </form>
      </Form>
    </AppDialog>
  );
}

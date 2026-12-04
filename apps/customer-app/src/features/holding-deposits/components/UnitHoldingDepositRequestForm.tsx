import { spacesHubHref } from "@customer-app/features/spaces/lib/spaces-hub";
import { useEffect, useMemo, useState } from "react";
import { appHref } from "@customer-app/shared/lib/app-href";
import { Link, useNavigate } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { ArrowLeft, ArrowRight, Check, HandCoins, MessageSquare } from "lucide-react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Form,
  FormDateInput,
  Input,
  Label,
  cn,
  showToast,
} from "@repo/ui";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import type { ExploreSpace } from "@customer-app/features/explore/lib/explore-spaces";
import {
  unitHoldingDepositRequestSchema,
  type UnitHoldingDepositRequestFormValues,
} from "@customer-app/features/holding-deposits/schemas/unit-holding-deposit-request.schema";

import {
  useCreateCustomerHoldingDeposit,
  useCustomerHoldingDepositsPage,
} from "@customer-app/shared/queries/customer-holding-deposit.query";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import {
  buildCustomerReturnUrl,
  customerSignInUrl,
} from "@customer-app/shared/lib/auth-actions";
import { toCustomerUserView } from "@customer-app/shared/lib/customer-user";
import {
  depositAmountFromUnitRate,
  inclusiveHoldDays,
} from "@customer-app/features/holding-deposits/lib/holding-deposit-deposit-calc";

function formatThb(amount: number): string {
  return amount.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

const STEPS = [
  { title: "Hold period", hint: "When do you need the unit?" },
  { title: "Payment", hint: "How are you paying the deposit?" },
  { title: "Your details", hint: "Review and confirm" },
] as const;

const STEP_FIELDS: Array<Array<keyof UnitHoldingDepositRequestFormValues>> = [
  ["holdStartDate", "holdEndDate", "depositAmount"],
  ["paymentDate", "paymentMethod", "applyOnSign", "bankTransferReference"],
  ["customerFullName", "customerEmail", "customerPhone"],
];

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function isoToLocalDate(iso: string): Date {
  return new Date(`${iso}T12:00:00`);
}

type UnitHoldingDepositRequestFormProps = {
  unit: ExploreSpace;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function UnitHoldingDepositRequestForm({
  unit,
  open,
  onOpenChange,
}: UnitHoldingDepositRequestFormProps) {  const navigate = useNavigate();
  const session = useAuthSession();
  const signedIn = Boolean(session?.accessToken && session.user?.role === "customer");
  const user = toCustomerUserView(session);
  const unitNumericId = Number(unit.id);

  const activeHoldQ = useCustomerHoldingDepositsPage(
    {
      pageNumber: 1,
      pageSize: 1,
      filter: {
        status: "ACTIVE",
        entityType: "UNIT",
        entityId: unitNumericId,
      },
    },
    { enabled: signedIn && Number.isFinite(unitNumericId) },
  );

  const createMut = useCreateCustomerHoldingDeposit();

  const defaultValues = useMemo<UnitHoldingDepositRequestFormValues>(
    () => ({
      holdStartDate: todayIso(),
      holdEndDate: "",
      depositAmount: 0,
      paymentMethod: "BANK_TRANSFER",
      paymentDate: todayIso(),
      bankTransferReference: "",
      customerFullName: user.fullName !== "Customer User" ? user.fullName : "",
      customerEmail: user.email !== "—" ? user.email : "",
      customerPhone: user.phone !== "—" ? user.phone : "",
      applyOnSign: "FIRST_MONTH_RENT",
    }),
    [user.email, user.fullName, user.phone],
  );

  const form = useForm<UnitHoldingDepositRequestFormValues>({
    resolver: zodResolver(unitHoldingDepositRequestSchema),
    defaultValues,
    mode: "onChange",
  });

  useEffect(() => {
    if (!open) return;
    form.reset(defaultValues);
  }, [open, unit.id, defaultValues, form]);

  const holdStartDate = useWatch({ control: form.control, name: "holdStartDate" });
  const holdEndDate = useWatch({ control: form.control, name: "holdEndDate" });

  const holdDays = useMemo(
    () =>
      holdStartDate && holdEndDate
        ? inclusiveHoldDays(holdStartDate, holdEndDate)
        : null,
    [holdStartDate, holdEndDate],
  );

  const autoDepositAmount = useMemo(
    () =>
      depositAmountFromUnitRate(unit.depositPricePerDay, holdStartDate ?? "", holdEndDate ?? ""),
    [unit.depositPricePerDay, holdStartDate, holdEndDate],
  );

  useEffect(() => {
    if (autoDepositAmount == null) return;
    form.setValue("depositAmount", autoDepositAmount, { shouldValidate: true });
  }, [autoDepositAmount, form]);

  const activeHold = activeHoldQ.data?.data?.[0];
  const virtualOfficeFull =
    unit.virtualOffice === true &&
    unit.virtualOfficeMaxSlots != null &&
    (unit.virtualOfficeAvailableSlots ?? 0) <= 0;

  const [step, setStep] = useState(0);

  useEffect(() => {
    if (open) setStep(0);
  }, [open, unit.id]);

  const paymentMethod = form.watch("paymentMethod");
  const depositAmountValue = form.watch("depositAmount");
  const lastStep = STEPS.length - 1;

  async function goNext() {
    const ok = await form.trigger(STEP_FIELDS[step]);
    if (ok) setStep((s) => Math.min(s + 1, lastStep));
  }

  async function onSubmit(values: UnitHoldingDepositRequestFormValues) {
    if (!signedIn) {
      navigate(customerSignInUrl(buildCustomerReturnUrl(appHref(`explore/${unit.id}`))));
      return;
    }
    if (!Number.isFinite(unitNumericId)) {
      showToast.error({ title: "Invalid unit" });
      return;
    }
    if (virtualOfficeFull) {
      showToast.error({
        title: "No slots available",
        description: "All virtual office addresses on this unit are currently taken.",
      });
      return;
    }
    try {
      const created = await createMut.mutateAsync({
        unitId: unitNumericId,
        holdStartDate: values.holdStartDate,
        holdEndDate: values.holdEndDate,
        depositAmount: values.depositAmount,
        paymentMethod: values.paymentMethod,
        paymentDate: values.paymentDate?.trim() || todayIso(),
        bankTransferReference: values.bankTransferReference?.trim() || null,
        customerFullName: values.customerFullName.trim(),
        customerEmail: values.customerEmail.trim(),
        customerPhone: values.customerPhone?.trim() || null,
        applyOnSign: values.applyOnSign,
      });
      showToast.success({
        title: "Holding deposit submitted",
        description: unit.virtualOffice
          ? "Your virtual office hold has been recorded for the dates you selected."
          : "This unit is now on hold for the dates you selected.",
      });
      if (created?.id) {
        navigate(appHref(`holding-deposits/${created.id}`));
      } else {
        navigate(spacesHubHref("holds"));
      }
    } catch (e) {
      showToast.error({
        title: "Could not submit holding deposit",
        description: extractApiErrorMessage(e),
      });
    }
  }

  if (signedIn && activeHold) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="flex max-h-[min(92vh,40rem)] w-[calc(100%-1.5rem)] max-w-lg flex-col gap-0 overflow-hidden p-0">
          <DialogHeader className="border-b border-border px-5 py-4 text-left">
            <DialogTitle className="flex items-center gap-2">
              <HandCoins className="size-5 text-brass" aria-hidden />
              Active hold on this unit
            </DialogTitle>
            <DialogDescription>
              You already have an active holding deposit for {unit.name}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 px-5 py-4">
            <p className="text-sm text-muted-foreground">
              View the agreement to download the PDF or request an extension.
            </p>
          </div>
          <DialogFooter className="gap-2 border-t border-border px-5 py-4 sm:justify-start">
            <Button type="button" asChild>
              <Link to={appHref(`holding-deposits/${activeHold.id}`)}>View agreement</Link>
            </Button>
            <Button type="button" variant="outline" asChild className="gap-2">
              <Link to={appHref("messages")}>
                <MessageSquare className="size-4" aria-hidden />
                Message admin
              </Link>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  if (virtualOfficeFull) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg p-0">
          <DialogHeader className="px-5 py-4 text-left">
            <DialogTitle>Virtual office full</DialogTitle>
            <DialogDescription>
              All {unit.virtualOfficeMaxSlots} virtual addresses on {unit.name} are currently taken.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 border-t border-border px-5 py-4 sm:justify-start">
            <Button type="button" variant="outline" asChild className="gap-2">
              <Link to={appHref("messages")}>
                <MessageSquare className="size-4" aria-hidden />
                Contact admin
              </Link>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[min(92vh,44rem)] w-[calc(100%-1.5rem)] max-w-lg flex-col gap-0 overflow-hidden p-0">
        <DialogHeader className="shrink-0 border-b border-border px-5 py-4 text-left">
          <DialogTitle className="flex items-center gap-2">
            <HandCoins className="size-5 text-brass" aria-hidden />
            Request a holding deposit
          </DialogTitle>
          <DialogDescription>
            {unit.virtualOffice && unit.virtualOfficeMaxSlots != null ? (
              <>
                {unit.virtualOfficeAvailableSlots ?? 0} of {unit.virtualOfficeMaxSlots} virtual
                addresses available. After payment details are submitted, your hold is recorded until
                the hold end date.
              </>
            ) : (
              <>
                Reserve {unit.name} for a limited period with a holding deposit. The unit is placed on
                hold until your hold end date.
              </>
            )}
          </DialogDescription>

          <ol className="mt-3 grid grid-cols-3 gap-2" aria-label="Progress">
            {STEPS.map((s, i) => {
              const done = i < step;
              const current = i === step;
              return (
                <li key={s.title} className="min-w-0" aria-current={current ? "step" : undefined}>
                  <div
                    className={cn(
                      "h-1 rounded-full transition-colors",
                      done || current ? "bg-primary" : "bg-border",
                    )}
                  />
                  <p
                    className={cn(
                      "mt-1.5 flex items-center gap-1 truncate text-[11px] font-semibold",
                      current ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {done ? <Check className="size-3 text-success" aria-hidden /> : null}
                    {i + 1}. {s.title}
                  </p>
                </li>
              );
            })}
          </ol>
        </DialogHeader>

        <Form {...form}>
          <form
            className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (step < lastStep) {
                void goNext();
                return;
              }
              void form.handleSubmit((values) => void onSubmit(values))(e);
            }}
            id="holding-deposit-request-form"
          >
            <p className="text-sm font-medium text-foreground">{STEPS[step].hint}</p>

            {step === 0 ? (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormDateInput
                    form={form}
                    name="holdStartDate"
                    label="Hold start"
                    required
                    disabledDate={{ before: isoToLocalDate(todayIso()) }}
                    wrapperClassName="space-y-1.5"
                    labelClassName="text-xs font-medium text-muted-foreground"
                  />
                  <FormDateInput
                    form={form}
                    name="holdEndDate"
                    label="Hold end"
                    required
                    disabledDate={{
                      before: isoToLocalDate(form.watch("holdStartDate") || todayIso()),
                    }}
                    wrapperClassName="space-y-1.5"
                    labelClassName="text-xs font-medium text-muted-foreground"
                  />
                </div>

                {unit.pricePerMonth != null || unit.pricePerYear != null ? (
                  <div className="rounded-lg border border-border/60 bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                    {unit.pricePerMonth != null ? (
                      <p>Listed rent: ฿{formatThb(unit.pricePerMonth)} / month</p>
                    ) : null}
                    {unit.pricePerYear != null ? (
                      <p>Listed rent: ฿{formatThb(unit.pricePerYear)} / year</p>
                    ) : null}
                  </div>
                ) : null}

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground">
                    Deposit amount (THB)
                  </Label>
                  <Input
                    type="number"
                    min={1}
                    step="0.01"
                    {...form.register("depositAmount", { valueAsNumber: true })}
                  />
                  {unit.depositPricePerDay != null &&
                  unit.depositPricePerDay > 0 &&
                  holdDays != null &&
                  autoDepositAmount != null ? (
                    <p className="text-xs text-muted-foreground">
                      ฿{formatThb(unit.depositPricePerDay)}/day × {holdDays} day
                      {holdDays === 1 ? "" : "s"} = ฿{formatThb(autoDepositAmount)}
                    </p>
                  ) : unit.depositPricePerDay == null || unit.depositPricePerDay <= 0 ? (
                    <p className="text-xs text-muted-foreground">
                      Enter deposit amount manually — no daily rate configured for this unit.
                    </p>
                  ) : null}
                  {form.formState.errors.depositAmount ? (
                    <p className="text-xs text-destructive">
                      {form.formState.errors.depositAmount.message}
                    </p>
                  ) : null}
                </div>
              </>
            ) : null}

            {step === 1 ? (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label
                      htmlFor="hd-payment-method"
                      className="text-xs font-medium text-muted-foreground"
                    >
                      Payment method
                    </Label>
                    <select
                      id="hd-payment-method"
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      {...form.register("paymentMethod")}
                    >
                      <option value="BANK_TRANSFER">Bank transfer</option>
                      <option value="CASH">Cash</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                  <FormDateInput
                    form={form}
                    name="paymentDate"
                    label="Payment date"
                    wrapperClassName="space-y-1.5"
                    labelClassName="text-xs font-medium text-muted-foreground"
                  />
                </div>

                {paymentMethod === "BANK_TRANSFER" ? (
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground">
                      Transfer reference
                    </Label>
                    <Input
                      placeholder="Slip or transaction ID"
                      {...form.register("bankTransferReference")}
                    />
                    {form.formState.errors.bankTransferReference ? (
                      <p className="text-xs text-destructive">
                        {form.formState.errors.bankTransferReference.message}
                      </p>
                    ) : null}
                  </div>
                ) : null}

                <div className="space-y-1.5">
                  <Label
                    htmlFor="hd-apply-on-sign"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    When you sign the lease, apply this deposit as
                  </Label>
                  <select
                    id="hd-apply-on-sign"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    {...form.register("applyOnSign")}
                  >
                    <option value="FIRST_MONTH_RENT">First month rent</option>
                    <option value="FULL_REFUND">Full refund</option>
                  </select>
                </div>
              </>
            ) : null}

            {step === 2 ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs text-muted-foreground">Full name</Label>
                    <Input {...form.register("customerFullName")} />
                    {form.formState.errors.customerFullName ? (
                      <p className="text-xs text-destructive">
                        {form.formState.errors.customerFullName.message}
                      </p>
                    ) : null}
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Email</Label>
                    <Input type="email" {...form.register("customerEmail")} />
                    {form.formState.errors.customerEmail ? (
                      <p className="text-xs text-destructive">
                        {form.formState.errors.customerEmail.message}
                      </p>
                    ) : null}
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs text-muted-foreground">Phone (optional)</Label>
                    <Input {...form.register("customerPhone")} />
                  </div>
                </div>

                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-xl border border-border bg-muted/40 p-4 text-sm">
                  <dt className="text-muted-foreground">Unit</dt>
                  <dd className="text-right font-medium text-foreground">{unit.name}</dd>
                  <dt className="text-muted-foreground">Hold period</dt>
                  <dd className="text-right font-medium text-foreground">
                    {holdStartDate} → {holdEndDate}
                    {holdDays != null ? ` (${holdDays} day${holdDays === 1 ? "" : "s"})` : ""}
                  </dd>
                  <dt className="text-muted-foreground">Deposit</dt>
                  <dd className="text-right font-semibold text-foreground">
                    ฿{formatThb(Number.isFinite(depositAmountValue) ? depositAmountValue : 0)}
                  </dd>
                  <dt className="text-muted-foreground">Payment</dt>
                  <dd className="text-right font-medium text-foreground">
                    {paymentMethod === "BANK_TRANSFER"
                      ? "Bank transfer"
                      : paymentMethod === "CASH"
                        ? "Cash"
                        : "Other"}
                  </dd>
                </dl>

                {!signedIn ? (
                  <p className="text-xs text-muted-foreground">
                    Sign in to submit a holding deposit for this unit.
                  </p>
                ) : null}
              </>
            ) : null}
          </form>
        </Form>

        <DialogFooter className="shrink-0 gap-2 border-t border-border px-5 py-4 sm:justify-between">
          {step === 0 ? (
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
          ) : (
            <Button
              type="button"
              variant="outline"
              className="gap-2"
              onClick={() => setStep((s) => Math.max(s - 1, 0))}
            >
              <ArrowLeft className="size-4" aria-hidden />
              Back
            </Button>
          )}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button type="button" variant="ghost" asChild className="gap-2">
              <Link to={appHref("messages")}>
                <MessageSquare className="size-4" aria-hidden />
                Contact admin
              </Link>
            </Button>
            {step < lastStep ? (
              <Button type="button" className="gap-2" onClick={() => void goNext()}>
                Continue
                <ArrowRight className="size-4" aria-hidden />
              </Button>
            ) : (
              <Button
                type="submit"
                form="holding-deposit-request-form"
                className="gap-2"
                disabled={createMut.isPending || virtualOfficeFull}
              >
                <HandCoins className="size-4" aria-hidden />
                {createMut.isPending
                  ? "Submitting…"
                  : signedIn
                    ? "Submit holding deposit"
                    : "Sign in to submit"}
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

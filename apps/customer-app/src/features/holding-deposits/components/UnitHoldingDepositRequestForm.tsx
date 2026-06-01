import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { HandCoins, MessageSquare } from "lucide-react";
import {
  Button,
  Form,
  FormDateInput,
  Input,
  Label,
  showToast,
} from "@repo/ui";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import type { ExploreSpace } from "@customer-app/features/explore/lib/explore-spaces";
import {
  unitHoldingDepositRequestSchema,
  type UnitHoldingDepositRequestFormValues,
} from "@customer-app/features/holding-deposits/schemas/unit-holding-deposit-request.schema";
import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";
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

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function isoToLocalDate(iso: string): Date {
  return new Date(`${iso}T12:00:00`);
}

type UnitHoldingDepositRequestFormProps = {
  unit: ExploreSpace;
};

export function UnitHoldingDepositRequestForm({ unit }: UnitHoldingDepositRequestFormProps) {
  const { orgHref } = useCustomerOrganization();
  const navigate = useNavigate();
  const session = useAuthSession();
  const [depositFormOpen, setDepositFormOpen] = useState(false);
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
    setDepositFormOpen(false);
  }, [unit.id]);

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

  async function onSubmit(values: UnitHoldingDepositRequestFormValues) {
    if (!signedIn) {
      navigate(customerSignInUrl(buildCustomerReturnUrl(orgHref(`explore/${unit.id}`))));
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
        navigate(orgHref(`holding-deposits/${created.id}`));
      } else {
        navigate(orgHref("holding-deposits"));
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
      <section className="overflow-hidden rounded-2xl border border-sky-200/60 bg-card shadow-sm dark:border-sky-900/40">
        <div className="h-1 w-full bg-sky-500/80" />
        <div className="space-y-4 p-5">
          <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
            <HandCoins className="size-5 text-sky-600 dark:text-sky-400" aria-hidden />
            Active hold on this unit
          </h2>
          <p className="text-sm text-muted-foreground">
            You already have an active holding deposit for {unit.name}. View the agreement to
            download the PDF or request an extension.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" asChild>
              <Link to={orgHref(`holding-deposits/${activeHold.id}`)}>View agreement</Link>
            </Button>
            <Button type="button" variant="outline" asChild className="gap-2">
              <Link to={orgHref("messages")}>
                <MessageSquare className="size-4" aria-hidden />
                Message admin
              </Link>
            </Button>
          </div>
        </div>
      </section>
    );
  }

  if (virtualOfficeFull) {
    return (
      <section className="overflow-hidden rounded-2xl border border-border bg-muted/30 p-5 shadow-sm">
        <h2 className="text-base font-semibold text-foreground">Virtual office full</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          All {unit.virtualOfficeMaxSlots} virtual addresses on {unit.name} are currently taken.
          Check back later or contact the property team.
        </p>
        <Button type="button" variant="outline" asChild className="mt-4 gap-2">
          <Link to={orgHref("messages")}>
            <MessageSquare className="size-4" aria-hidden />
            Contact admin
          </Link>
        </Button>
      </section>
    );
  }

  if (!depositFormOpen) {
    return (
      <section className="overflow-hidden rounded-2xl border border-sky-200/60 bg-card shadow-sm dark:border-sky-900/40">
        <div className="h-1 w-full bg-sky-500/80" />
        <div className="space-y-4 p-5">
          <h2 className="text-base font-semibold leading-snug text-foreground">
            {unit.virtualOffice ? "Reserve a virtual address" : "Do you want to reserve this room?"}
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {unit.virtualOffice && unit.virtualOfficeMaxSlots != null ? (
              <>
                {unit.virtualOfficeAvailableSlots ?? 0} of {unit.virtualOfficeMaxSlots} virtual
                addresses available on {unit.name}. Place a holding deposit to secure yours — we&apos;ll
                show dates, amount, and payment details when you proceed.
              </>
            ) : (
              <>
                You can place a short-term hold on {unit.name} with a holding deposit. We&apos;ll show
                dates, amount, and payment details only when you&apos;re ready to proceed.
              </>
            )}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Button
              type="button"
              className="w-full gap-2 sm:w-auto"
              onClick={() => setDepositFormOpen(true)}
            >
              <HandCoins className="size-4" aria-hidden />
              Hold this deposit
            </Button>
            <Button type="button" variant="outline" asChild className="w-full gap-2 sm:w-auto">
              <Link to={orgHref("messages")}>
                <MessageSquare className="size-4" aria-hidden />
                Contact admin first
              </Link>
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-sky-200/60 bg-card shadow-sm dark:border-sky-900/40">
      <div className="h-1 w-full bg-sky-500/80" />
      <div className="space-y-4 px-5 pt-4 pb-2">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
            <HandCoins className="size-5 text-sky-600 dark:text-sky-400" aria-hidden />
            Request a holding deposit
          </h2>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="shrink-0 text-muted-foreground hover:text-foreground"
            onClick={() => setDepositFormOpen(false)}
          >
            Back
          </Button>
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {unit.virtualOffice && unit.virtualOfficeMaxSlots != null ? (
            <>
              {unit.virtualOfficeAvailableSlots ?? 0} of {unit.virtualOfficeMaxSlots} virtual
              addresses available. After payment details are submitted, your hold is recorded until
              the hold end date.
            </>
          ) : (
            <>
              Reserve this unit for a limited period with a holding deposit. After payment details are
              submitted, the unit will be placed on hold until your hold end date.
            </>
          )}
        </p>
      </div>

      <Form {...form}>
        <form
          className="space-y-4 px-5 pb-5"
          onSubmit={form.handleSubmit((values) => void onSubmit(values))}
        >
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
            <div className="rounded-lg border border-border/60 bg-muted/10 px-3 py-2 text-xs text-muted-foreground">
              {unit.pricePerMonth != null ? (
                <p>Listed rent: ฿{formatThb(unit.pricePerMonth)} / month</p>
              ) : null}
              {unit.pricePerYear != null ? (
                <p>Listed rent: ฿{formatThb(unit.pricePerYear)} / year</p>
              ) : null}
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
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
            <FormDateInput
              form={form}
              name="paymentDate"
              label="Payment date"
              wrapperClassName="space-y-1.5"
              labelClassName="text-xs font-medium text-muted-foreground"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="hd-payment-method" className="text-xs font-medium text-muted-foreground">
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
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground">
                Apply deposit when you sign
              </Label>
              <select
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                {...form.register("applyOnSign")}
              >
                <option value="FIRST_MONTH_RENT">First month rent</option>
                <option value="SECURITY_DEPOSIT">Security deposit</option>
                <option value="FULL_REFUND">Full refund</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
          </div>

          {form.watch("paymentMethod") === "BANK_TRANSFER" ? (
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-muted-foreground">
                Transfer reference
              </Label>
              <Input placeholder="Slip or transaction ID" {...form.register("bankTransferReference")} />
              {form.formState.errors.bankTransferReference ? (
                <p className="text-xs text-destructive">
                  {form.formState.errors.bankTransferReference.message}
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="rounded-xl border border-border/80 bg-muted/20 p-4">
            <p className="text-xs font-medium text-muted-foreground">Your details</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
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
          </div>

          {!signedIn ? (
            <p className="text-xs text-muted-foreground">
              Sign in to submit a holding deposit for this unit.
            </p>
          ) : null}

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Button
              type="submit"
              className="w-full gap-2 sm:w-auto"
              disabled={createMut.isPending || virtualOfficeFull}
            >
              <HandCoins className="size-4" aria-hidden />
              {createMut.isPending
                ? "Submitting…"
                : signedIn
                  ? "Submit holding deposit"
                  : "Sign in to submit"}
            </Button>
            <Button type="button" variant="outline" asChild className="w-full gap-2 sm:w-auto">
              <Link to={orgHref("messages")}>
                <MessageSquare className="size-4" aria-hidden />
                Contact admin
              </Link>
            </Button>
          </div>
        </form>
      </Form>
    </section>
  );
}

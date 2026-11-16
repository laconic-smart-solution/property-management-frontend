import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormSelect,
  type FormSelectOption,
  FormTextInput,
} from "@repo/ui";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import {
  AppDialog,
  DialogActions,
} from "@tenant-management/components/AppDialog";
import {
  customerFormSchema,
  type CustomerFormValues,
} from "@tenant-management/features/customer/schemas/customer-form.schema";
import { LilyUserCombobox } from "@tenant-management/features/customer/components/LilyUserCombobox";
import {
  useTnntCustomer,
  useUpdateTnntCustomer,
} from "@tenant-management/shared/queries/tnnt-customer.query";
import type { TnntCustomerDto } from "@tenant-management/shared/types/tnnt-api.types";

const CUSTOMER_TYPE_OPTIONS: FormSelectOption[] = [
  { value: "INDIVIDUAL", label: "Individual" },
  { value: "CORPORATE", label: "Corporate" },
];

const STATUS_OPTIONS: FormSelectOption[] = [
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
  { value: "BLACKLISTED", label: "Blacklisted" },
];

const LANGUAGE_OPTIONS: FormSelectOption[] = [
  { value: "EN", label: "English" },
  { value: "TH", label: "Thai" },
];

const CUSTOMER_EDIT_FORM_ID = "tnnt-customer-edit-form";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer: TnntCustomerDto | null;
};

export function CustomerEditDialog({ open, onOpenChange, customer }: Props) {
  const update = useUpdateTnntCustomer();
  const detailQuery = useTnntCustomer(customer?.id, { enabled: open && customer != null });
  const activeCustomer = detailQuery.data ?? customer;
  const [linkedUserId, setLinkedUserId] = useState<number | null>(null);

  const form = useForm<CustomerFormValues>({
    resolver: zodResolver(customerFormSchema),
    defaultValues: {
      companyName: "",
      customerType: "INDIVIDUAL",
      nationality: "",
      phone: "",
      address: "",
      taxId: "",
      preferredLanguage: "EN",
      status: "ACTIVE",
    },
  });

  useEffect(() => {
    if (!open || !activeCustomer) return;
    setLinkedUserId(activeCustomer.userId ?? activeCustomer.userAccountId ?? null);
    form.reset({
      companyName: activeCustomer.companyName ?? "",
      customerType: activeCustomer.customerType ?? "INDIVIDUAL",
      nationality: activeCustomer.nationality ?? "",
      phone: activeCustomer.phone ?? "",
      address: activeCustomer.address ?? "",
      taxId: activeCustomer.taxId ?? "",
      preferredLanguage: activeCustomer.preferredLanguage ?? "EN",
      status: activeCustomer.status ?? "ACTIVE",
    });
  }, [open, activeCustomer, form]);

  async function onSubmit(values: CustomerFormValues) {
    if (!customer?.id) return;
    const payload = {
      ...values,
      userId: linkedUserId ?? undefined,
      nationality: values.nationality || undefined,
      address: values.address || undefined,
      taxId: values.taxId || undefined,
    };
    await update.mutateAsync({ id: customer.id, body: payload });
    onOpenChange(false);
  }

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title={customer?.companyName ?? "Edit user"}
      description="Update profile information for this organization member."
      className="max-h-[min(720px,90vh)]"
      footer={
        <DialogActions
          onCancel={() => onOpenChange(false)}
          saveLabel="Save changes"
          saving={update.isPending}
          submitFormId={CUSTOMER_EDIT_FORM_ID}
        />
      }
    >
      <Form {...form}>
        <form
          id={CUSTOMER_EDIT_FORM_ID}
          className="space-y-4"
          onSubmit={(e) => void form.handleSubmit(onSubmit)(e)}
        >
          <FormTextInput
            form={form}
            name="companyName"
            label="Company / Name"
            required
            placeholder="Acme Co. or John Doe"
          />
          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">Linked user account</p>
            <LilyUserCombobox
              value={linkedUserId}
              onChange={(userId, user) => {
                setLinkedUserId(userId);
                if (!user) return;
                const currentName = form.getValues("companyName").trim();
                if (!currentName) {
                  const fullName = [user.firstName?.trim(), user.lastName?.trim()]
                    .filter(Boolean)
                    .join(" ")
                    .trim();
                  if (fullName) {
                    form.setValue("companyName", fullName, {
                      shouldDirty: true,
                    });
                  }
                }
              }}
              disabled={update.isPending}
            />
          </div>
          <FormSelect
            form={form}
            name="customerType"
            label="Customer Type"
            required
            options={CUSTOMER_TYPE_OPTIONS}
          />
          <FormTextInput
            form={form}
            name="phone"
            label="Phone"
            placeholder="+66 81 234 5678"
          />
          <FormTextInput
            form={form}
            name="nationality"
            label="Nationality"
            placeholder="Thai"
          />
          <FormTextInput
            form={form}
            name="address"
            label="Address"
            placeholder="123 Main St, Bangkok"
          />
          <FormTextInput
            form={form}
            name="taxId"
            label="Tax ID"
            placeholder="0105561234567"
          />
          <FormSelect
            form={form}
            name="preferredLanguage"
            label="Preferred Language"
            required
            options={LANGUAGE_OPTIONS}
          />
          <FormSelect
            form={form}
            name="status"
            label="Status"
            required
            options={STATUS_OPTIONS}
          />
        </form>
      </Form>
    </AppDialog>
  );
}

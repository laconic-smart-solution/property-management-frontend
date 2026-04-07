import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormSelect,
  type FormSelectOption,
  FormTextInput,
} from "@repo/ui";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { AppDrawer, DrawerFooterActions } from "@tenant-management/components/AppDrawer";
import {
  customerFormSchema,
  type CustomerFormValues,
} from "@tenant-management/features/customer/schemas/customer-form.schema";
import { useUpdateTnntCustomer } from "@tenant-management/shared/queries/tnnt-customer.query";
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

const CUSTOMER_DRAWER_FORM_ID = "tnnt-customer-drawer-form";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customer: TnntCustomerDto | null;
};

export function CustomerDrawer({ open, onOpenChange, customer }: Props) {
  const update = useUpdateTnntCustomer();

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
    if (!open || !customer) return;
    form.reset({
      companyName: customer.companyName ?? "",
      customerType: customer.customerType ?? "INDIVIDUAL",
      nationality: customer.nationality ?? "",
      phone: customer.phone ?? "",
      address: customer.address ?? "",
      taxId: customer.taxId ?? "",
      preferredLanguage: customer.preferredLanguage ?? "EN",
      status: customer.status ?? "ACTIVE",
    });
  }, [open, customer, form]);

  async function onSubmit(values: CustomerFormValues) {
    if (!customer?.id) return;
    const payload = {
      ...values,
      nationality: values.nationality || undefined,
      address: values.address || undefined,
      taxId: values.taxId || undefined,
    };
    await update.mutateAsync({ id: customer.id, body: payload });
    onOpenChange(false);
  }

  return (
    <AppDrawer
      open={open}
      onOpenChange={onOpenChange}
      title={customer?.companyName ?? "Edit tenant"}
      description="Update tenant profile information."
      footer={
        <DrawerFooterActions
          onClose={() => onOpenChange(false)}
          primaryLabel="Save changes"
          onPrimary={() => void form.handleSubmit(onSubmit)()}
          primaryPending={update.isPending}
        />
      }
    >
      <Form {...form}>
        <form
          id={CUSTOMER_DRAWER_FORM_ID}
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
            required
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
    </AppDrawer>
  );
}

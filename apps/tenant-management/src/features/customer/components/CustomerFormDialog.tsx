import { zodResolver } from "@hookform/resolvers/zod";
import {
  Form,
  FormSelect,
  type FormSelectOption,
  FormTextInput,
} from "@repo/ui";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { AppDialog, DialogActions } from "@tenant-management/components/AppDialog";
import {
  customerFormSchema,
  type CustomerFormValues,
} from "@tenant-management/features/customer/schemas/customer-form.schema";
import { LilyUserCombobox } from "@tenant-management/features/customer/components/LilyUserCombobox";
import {
  useCreateTnntCustomer,
  useUpdateTnntCustomer,
} from "@tenant-management/shared/queries/tnnt-customer.query";
import type { TnntCustomerDto } from "@tenant-management/shared/types/tnnt-api.types";
import { useState } from "react";

export const CUSTOMER_FORM_ID = "tnnt-customer-form";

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

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: TnntCustomerDto | null;
};

export function CustomerFormDialog({ open, onOpenChange, editing }: Props) {
  const create = useCreateTnntCustomer();
  const update = useUpdateTnntCustomer();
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
    if (!open) return;
    if (editing && editing.id != null) {
      setLinkedUserId(editing.userId ?? editing.userAccountId ?? null);
      form.reset({
        companyName: editing.companyName ?? "",
        customerType: editing.customerType ?? "INDIVIDUAL",
        nationality: editing.nationality ?? "",
        phone: editing.phone ?? "",
        address: editing.address ?? "",
        taxId: editing.taxId ?? "",
        preferredLanguage: editing.preferredLanguage ?? "EN",
        status: editing.status ?? "ACTIVE",
      });
      return;
    }
    setLinkedUserId(null);
    form.reset({
      companyName: "",
      customerType: "INDIVIDUAL",
      nationality: "",
      phone: "",
      address: "",
      taxId: "",
      preferredLanguage: "EN",
      status: "ACTIVE",
    });
  }, [open, editing, form]);

  const saving = create.isPending || update.isPending;

  async function onSubmit(values: CustomerFormValues) {
    const payload = {
      ...values,
      userId: linkedUserId ?? undefined,
      nationality: values.nationality || undefined,
      address: values.address || undefined,
      taxId: values.taxId || undefined,
    };
    if (editing?.id != null) {
      await update.mutateAsync({ id: editing.id, body: payload });
    } else {
      await create.mutateAsync(payload);
    }
    onOpenChange(false);
  }

  return (
    <AppDialog
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? "Edit tenant" : "Add tenant"}
      description="Manage tenant profile and contact details."
      footer={
        <DialogActions
          submitFormId={CUSTOMER_FORM_ID}
          onCancel={() => onOpenChange(false)}
          saveLabel={editing ? "Save changes" : "Create tenant"}
          saving={saving}
        />
      }
    >
      <Form {...form}>
        <form
          id={CUSTOMER_FORM_ID}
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
              disabled={saving}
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
    </AppDialog>
  );
}

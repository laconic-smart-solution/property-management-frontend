import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Form, FormTextInput, showToast } from "@repo/ui";
import {
  AppDialog,
  DialogActions,
} from "@tenant-management/components/AppDialog";
import { useChangeUserCredentials } from "@tenant-management/shared/queries/tnnt-customer.query";

const FORM_ID = "change-user-credentials-form";

const changeUserCredentialsSchema = z.object({
  newEmail: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .max(254, "Email is too long."),
  newUsername: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters.")
    .max(50, "Username must be at most 50 characters.")
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "Use letters, numbers, dots, underscores, or hyphens.",
    ),
});

type ChangeUserCredentialsFormValues = z.infer<typeof changeUserCredentialsSchema>;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: number | null;
  currentEmail: string;
  currentUsername: string;
};

export function ChangeUserCredentialsDialog({
  open,
  onOpenChange,
  userId,
  currentEmail,
  currentUsername,
}: Props) {
  const changeCredentials = useChangeUserCredentials();
  const pending = changeCredentials.isPending;

  const form = useForm<ChangeUserCredentialsFormValues>({
    resolver: zodResolver(changeUserCredentialsSchema),
    defaultValues: {
      newEmail: currentEmail,
      newUsername: currentUsername,
    },
  });

  useEffect(() => {
    if (open) {
      form.reset({
        newEmail: currentEmail,
        newUsername: currentUsername,
      });
    }
  }, [open, currentEmail, currentUsername, form]);

  const handleOpenChange = (next: boolean) => {
    if (pending) return;
    onOpenChange(next);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    if (userId == null || userId <= 0) {
      showToast.error({
        title: "Cannot change credentials",
        description: "This user has no linked Lily user id.",
      });
      return;
    }

    const emailChanged =
      values.newEmail.trim().toLowerCase() !== currentEmail.trim().toLowerCase();
    const usernameChanged = values.newUsername.trim() !== currentUsername.trim();

    if (!emailChanged && !usernameChanged) {
      form.setError("newUsername", {
        type: "manual",
        message: "Change the email or username before saving.",
      });
      return;
    }

    await changeCredentials.mutateAsync({
      userId,
      body: {
        ...(emailChanged ? { newEmail: values.newEmail.trim() } : {}),
        ...(usernameChanged ? { newUsername: values.newUsername.trim() } : {}),
      },
    });
    showToast.success({ title: "Login details updated" });
    onOpenChange(false);
  });

  return (
    <AppDialog
      open={open}
      onOpenChange={handleOpenChange}
      title="Change email & username"
      description="Updates this member's sign-in email and username in the identity server and Lily. No password is required for admin changes."
      footer={
        <DialogActions
          onCancel={() => handleOpenChange(false)}
          saveLabel="Save changes"
          saving={pending}
          submitFormId={FORM_ID}
        />
      }
    >
      <Form {...form}>
        <form id={FORM_ID} className="space-y-4" onSubmit={onSubmit} noValidate>
          <FormTextInput
            form={form}
            name="newEmail"
            type="email"
            label="Email"
            autoComplete="off"
            inputMode="email"
            placeholder="user@example.com"
            disabled={pending}
            required
          />
          <FormTextInput
            form={form}
            name="newUsername"
            label="Username"
            autoComplete="off"
            placeholder="username"
            disabled={pending}
            required
          />
        </form>
      </Form>
    </AppDialog>
  );
}

import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Form,
  FormTextInput,
} from "@repo/ui";
import { useChangeCredentials } from "@customer-app/shared/queries/customer-account.query";
import type { ChangeCredentialsRequest } from "@customer-app/shared/types/customer-account.types";

const changeCredentialsSchema = z.object({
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
  currentPassword: z.string().min(1, "Enter your current password."),
});

type ChangeCredentialsFormValues = z.infer<typeof changeCredentialsSchema>;

export type ChangeCredentialsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentEmail: string;
  currentUsername: string;
};

export function ChangeCredentialsDialog({
  open,
  onOpenChange,
  currentEmail,
  currentUsername,
}: ChangeCredentialsDialogProps) {
  const changeCredentials = useChangeCredentials();
  const pending = changeCredentials.isPending;

  const form = useForm<ChangeCredentialsFormValues>({
    resolver: zodResolver(changeCredentialsSchema),
    defaultValues: {
      newEmail: currentEmail,
      newUsername: currentUsername,
      currentPassword: "",
    },
  });

  // Keep the form in sync with the latest profile whenever the dialog (re)opens.
  useEffect(() => {
    if (open) {
      form.reset({
        newEmail: currentEmail,
        newUsername: currentUsername,
        currentPassword: "",
      });
    }
  }, [open, currentEmail, currentUsername, form]);

  const handleOpenChange = (next: boolean) => {
    if (pending) return;
    onOpenChange(next);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    const emailChanged =
      values.newEmail.trim().toLowerCase() !== currentEmail.trim().toLowerCase();
    const usernameChanged = values.newUsername.trim() !== currentUsername.trim();

    if (!emailChanged && !usernameChanged) {
      form.setError("newUsername", {
        type: "manual",
        message: "Change your email or username before saving.",
      });
      return;
    }

    const payload: ChangeCredentialsRequest = {
      currentPassword: values.currentPassword,
    };
    if (emailChanged) payload.newEmail = values.newEmail.trim();
    if (usernameChanged) payload.newUsername = values.newUsername.trim();

    try {
      await changeCredentials.mutateAsync(payload);
      onOpenChange(false);
    } catch (error: unknown) {
      // Surface the server message inline on the password field (most common: wrong password).
      form.setError("currentPassword", {
        type: "server",
        message:
          error instanceof Error
            ? error.message
            : "Could not update your account. Please try again.",
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[min(90vh,640px)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Change email &amp; username</DialogTitle>
          <DialogDescription>
            Update your email or username. For your security, enter your current
            password to confirm these changes.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form className="space-y-4" onSubmit={onSubmit} noValidate>
            <FormTextInput
              form={form}
              name="newEmail"
              type="email"
              label="Email"
              autoComplete="email"
              inputMode="email"
              placeholder="you@example.com"
              disabled={pending}
              required
            />
            <FormTextInput
              form={form}
              name="newUsername"
              label="Username"
              autoComplete="username"
              placeholder="your-username"
              disabled={pending}
              required
            />
            <FormTextInput
              form={form}
              name="currentPassword"
              type="password"
              label="Current password"
              autoComplete="current-password"
              placeholder="Enter your current password"
              disabled={pending}
              required
            />

            <DialogFooter className="gap-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() => handleOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={pending}>
                {pending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    Saving…
                  </>
                ) : (
                  "Save changes"
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

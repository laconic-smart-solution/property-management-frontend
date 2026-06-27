import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";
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
  showToast,
} from "@repo/ui";
import { useChangeUserCredentials } from "@tenant-management/shared/queries/tnnt-customer.query";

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
  userId: number;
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

    try {
      await changeCredentials.mutateAsync({
        userId,
        body: {
          ...(emailChanged ? { newEmail: values.newEmail.trim() } : {}),
          ...(usernameChanged ? { newUsername: values.newUsername.trim() } : {}),
        },
      });
      showToast.success({ title: "Login details updated" });
      onOpenChange(false);
    } catch (error: unknown) {
      showToast.error({
        title: "Could not update login details",
        description: error instanceof Error ? error.message : "Please try again.",
      });
    }
  });

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[min(90vh,640px)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Change email &amp; username</DialogTitle>
          <DialogDescription>
            Updates this member&apos;s sign-in email and username in the identity server and Lily.
            No password is required for admin changes.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form className="space-y-4" onSubmit={onSubmit} noValidate>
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

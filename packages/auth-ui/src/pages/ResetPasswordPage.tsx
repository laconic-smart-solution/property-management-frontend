import { Link } from "react-router-dom";
import { Button, Input, Label } from "@repo/ui";
import { Loader2 } from "lucide-react";
import { useResetPassword } from "../hooks/useResetPassword";

export function ResetPasswordPage() {
  const {
    email,
    accessToken,
    newPassword,
    confirmPassword,
    setNewPassword,
    setConfirmPassword,
    canSubmit,
    submit,
    isPending,
    error,
  } = useResetPassword();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md">
            <span className="text-lg font-bold">PM</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Reset password
          </h1>
          <p className="text-center text-sm text-muted-foreground">
            {email ? `Set a new password for ${email}` : "Set your new password"}
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="space-y-4"
        >
          <div className="space-y-2">
            <Label htmlFor="new-password">New password</Label>
            <Input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              minLength={8}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirm-password">Confirm password</Label>
            <Input
              id="confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={8}
              required
            />
          </div>

          {!accessToken ? (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              Missing reset token. Please verify OTP again.
            </p>
          ) : null}

          {newPassword &&
          confirmPassword &&
          newPassword !== confirmPassword ? (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              Passwords do not match.
            </p>
          ) : null}

          {error ? (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          ) : null}

          <Button className="w-full" type="submit" disabled={!canSubmit || isPending}>
            {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Save new password
          </Button>
        </form>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          Back to{" "}
          <Link className="text-primary underline underline-offset-2" to="/login">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}


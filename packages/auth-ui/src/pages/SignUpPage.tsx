import { useState } from "react";
import { Link } from "react-router-dom";
import { Button, Input, Label } from "@repo/ui";
import { Loader2 } from "lucide-react";
import { useSignUp } from "../hooks/useSignUp";

export function SignUpPage() {
  const { mutate, isPending, error, clearError } = useSignUp();
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    loginName: "",
    loginEmail: "",
    password: "",
    phoneNumber: "",
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    mutate({
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      loginName: form.loginName.trim(),
      loginEmail: form.loginEmail.trim(),
      password: form.password,
      phoneNumber: form.phoneNumber.trim() || null,
    });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md">
            <span className="text-lg font-bold">PM</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Create account
          </h1>
          <p className="text-sm text-muted-foreground">
            Sign up and verify OTP to continue
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="firstName">First name</Label>
              <Input
                id="firstName"
                value={form.firstName}
                onChange={(e) =>
                  setForm((p) => ({ ...p, firstName: e.target.value }))
                }
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastName">Last name</Label>
              <Input
                id="lastName"
                value={form.lastName}
                onChange={(e) =>
                  setForm((p) => ({ ...p, lastName: e.target.value }))
                }
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="username">Username</Label>
            <Input
              id="username"
              value={form.loginName}
              onChange={(e) =>
                setForm((p) => ({ ...p, loginName: e.target.value }))
              }
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={form.loginEmail}
              onChange={(e) =>
                setForm((p) => ({ ...p, loginEmail: e.target.value }))
              }
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              value={form.password}
              onChange={(e) =>
                setForm((p) => ({ ...p, password: e.target.value }))
              }
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="phoneNumber">Phone number (optional)</Label>
            <Input
              id="phoneNumber"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="+66 81 234 5678"
              value={form.phoneNumber}
              onChange={(e) =>
                setForm((p) => ({ ...p, phoneNumber: e.target.value }))
              }
            />
          </div>

          {error ? (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          ) : null}

          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Sign up
          </Button>
        </form>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link className="text-primary underline underline-offset-2" to="/login">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}


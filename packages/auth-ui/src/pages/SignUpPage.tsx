import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Button, Form, FormTextInput } from "@repo/ui";
import { Loader2 } from "lucide-react";
import { useSignUp } from "../hooks/useSignUp";
import {
  signUpFormSchema,
  type SignUpFormValues,
} from "../schemas/sign-up-form.schema";

export function SignUpPage() {
  const { mutate, isPending, error, clearError } = useSignUp();
  const form = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpFormSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      loginName: "",
      loginEmail: "",
      password: "",
      confirmPassword: "",
      phoneNumber: "",
    },
  });

  const onSubmit = form.handleSubmit((values) => {
    clearError();
    mutate({
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      loginName: values.loginName.trim(),
      loginEmail: values.loginEmail.trim(),
      password: values.password,
      phoneNumber: values.phoneNumber?.trim() || null,
    });
  });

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

        <Form {...form}>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <FormTextInput
                form={form}
                name="firstName"
                label="First name"
                placeholder="Jane"
                autoComplete="given-name"
                required
              />
              <FormTextInput
                form={form}
                name="lastName"
                label="Last name"
                placeholder="Doe"
                autoComplete="family-name"
                required
              />
            </div>

            <FormTextInput
              form={form}
              name="loginName"
              label="Username"
              placeholder="jane.doe"
              autoComplete="username"
              required
            />
            <FormTextInput
              form={form}
              name="loginEmail"
              label="Email"
              type="email"
              placeholder="you@company.com"
              autoComplete="email"
              required
            />
            <FormTextInput
              form={form}
              name="password"
              label="Password"
              type="password"
              placeholder="••••••••"
              autoComplete="new-password"
              required
            />
            <FormTextInput
              form={form}
              name="confirmPassword"
              label="Confirm password"
              type="password"
              placeholder="••••••••"
              autoComplete="new-password"
              required
            />
            <FormTextInput
              form={form}
              name="phoneNumber"
              label="Phone number (optional)"
              type="tel"
              placeholder="+66 81 234 5678"
            />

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
        </Form>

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


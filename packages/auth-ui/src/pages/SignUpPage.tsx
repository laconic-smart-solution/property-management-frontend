import { zodResolver } from "@hookform/resolvers/zod";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Button, Form, FormTextInput } from "@repo/ui";
import { Loader2 } from "lucide-react";
import { useAuthJoinPath } from "../hooks/useAuthJoinPath";
import { useSignUp } from "../hooks/useSignUp";
import {
  signUpFormSchema,
  type SignUpFormValues,
} from "../schemas/sign-up-form.schema";
import { useRouteOrganizationCode } from "../hooks/useRouteOrganizationCode";
import { orgScopedAuthSegment } from "../lib/auth-path";
import { AuthSplitLayout } from "../components/AuthSplitLayout";
import { AuthTermsCheckbox } from "../components/AuthTermsCheckbox";
import signupImage from "../assets/auth-signup.jpg";

export function SignUpPage() {
  const join = useAuthJoinPath();
  const routeOrgCode = useRouteOrganizationCode();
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
      acceptTerms: false,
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
    <AuthSplitLayout
      image={signupImage}
      imageAlt="Private office with city view"
      panelEyebrow="Join us"
      panelTitle="Make a space yours."
      panelCaption="Create an account to book desks, rooms, and private offices in one place."
    >
      <div className="mb-8">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
          Create account
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">
          Get started
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Sign up and verify with OTP to continue.
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <FormTextInput
              form={form}
              name="firstName"
              label="First name"
              required
            />
            <FormTextInput
              form={form}
              name="lastName"
              label="Last name"
              required
            />
          </div>

          <FormTextInput form={form} name="loginName" label="Username" required />
          <FormTextInput
            form={form}
            name="loginEmail"
            label="Email"
            type="email"
            required
          />
          <FormTextInput
            form={form}
            name="password"
            label="Password"
            type="password"
            required
          />
          <FormTextInput
            form={form}
            name="confirmPassword"
            label="Confirm password"
            type="password"
            required
          />
          <FormTextInput
            form={form}
            name="phoneNumber"
            label="Phone number (optional)"
            type="tel"
            placeholder="+66 81 234 5678"
          />

          <AuthTermsCheckbox form={form} name="acceptTerms" />

          {error ? (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          ) : null}

          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : null}
            Sign up
          </Button>
        </form>
      </Form>

      <p className="mt-4 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          className="text-primary underline underline-offset-2"
          to={join(orgScopedAuthSegment(routeOrgCode, "login"))}
        >
          Sign in
        </Link>
      </p>
    </AuthSplitLayout>
  );
}

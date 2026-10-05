import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { Link } from "react-router-dom";
import { FormCheckbox } from "@repo/ui";
import { useAuthUiConfig } from "../context/AuthUiConfigContext";

type AuthTermsCheckboxProps<T extends FieldValues> = {
  form: UseFormReturn<T>;
  name: Path<T>;
};

export function AuthTermsCheckbox<T extends FieldValues>({
  form,
  name,
}: AuthTermsCheckboxProps<T>) {
  const { termsHref, privacyHref } = useAuthUiConfig();

  return (
    <FormCheckbox
      form={form}
      name={name}
      required
      label={
        <span>
          I agree to the{" "}
          <Link
            to={termsHref}
            className="text-primary underline underline-offset-2"
            onClick={(event) => event.stopPropagation()}
          >
            terms and conditions
          </Link>{" "}
          and{" "}
          <Link
            to={privacyHref}
            className="text-primary underline underline-offset-2"
            onClick={(event) => event.stopPropagation()}
          >
            privacy policy
          </Link>
          .
        </span>
      }
    />
  );
}

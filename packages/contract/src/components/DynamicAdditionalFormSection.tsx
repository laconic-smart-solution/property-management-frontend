import {
  cn,
  FormInputRenderer,
  type FormInputRendererProps,
} from "@repo/ui";
import type { ReactNode } from "react";
import { useId, useMemo } from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";
import type { FrmFormDto } from "../types";
import { frmFormToDynamicFields } from "../lib/frm-form-to-dynamic-fields";
import { getFrmFormRevisionKey } from "../lib/frm-form-revision";

export type DynamicAdditionalFormSectionProps<T extends FieldValues> = {
  form: UseFormReturn<T>;
  /** Resolved `frm_form` (e.g. from `useFrmFormQuery`). */
  frmForm: FrmFormDto | null | undefined;
  title?: ReactNode;
  description?: ReactNode;
  className?: string;
  fallbackRender?: FormInputRendererProps<T>["fallbackRender"];
};

/**
 * Renders the “Google Form” portion of a contract: all `frm` inputs in `displayOrder`
 * using {@link FormInputRenderer}. Omit when `additionalFormId` is null or template not loaded.
 */
export function DynamicAdditionalFormSection<T extends FieldValues>({
  form,
  frmForm,
  title = "Additional information",
  description,
  className,
  fallbackRender,
}: DynamicAdditionalFormSectionProps<T>) {
  const headingId = useId();
  const fields = useMemo(
    () => (frmForm ? frmFormToDynamicFields(frmForm) : []),
    [frmForm],
  );
  const instanceKey = frmForm ? getFrmFormRevisionKey(frmForm) : "";

  if (!frmForm || fields.length === 0) {
    return null;
  }

  return (
    <section
      className={cn("space-y-4 rounded-xl border border-border bg-card p-5 shadow-sm", className)}
      aria-labelledby={headingId}
    >
      {title ? (
        <h3 id={headingId} className="text-sm font-semibold text-foreground">
          {title}
        </h3>
      ) : null}
      {description ? (
        <p className="text-sm text-muted-foreground">{description}</p>
      ) : null}
      <div className="space-y-4">
        {fields.map((field) => (
          <FormInputRenderer<T>
            key={`${instanceKey}:${field.name}`}
            form={form}
            field={field}
            fallbackRender={fallbackRender}
          />
        ))}
      </div>
    </section>
  );
}

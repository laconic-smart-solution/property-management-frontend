import type { FormSelectOption } from "./FormSelect";

/** Shared shape every backend field should send (extend per `type`). */
export type DynamicFormFieldCommon = {
  /** Unique key — must match `react-hook-form` path / defaultValues. */
  name: string;
  label: string;
  /** Helper shown under the control (plain text; not wired to `FormDescription` id). */
  description?: string;
  required?: boolean;
  disabled?: boolean;
  wrapperClassName?: string;
  /** Backend `frm_input.id` when mapped from Lily (e.g. additional-form PDF preview). */
  frmInputId?: number;
};

/**
 * Serializable field definitions (e.g. JSON from API) → {@link FormInputRenderer}.
 * Add union members as you introduce new backend kinds.
 */
export type DynamicFormField =
  | (DynamicFormFieldCommon & {
      type: "text" | "email" | "url" | "tel" | "password" | "search";
      placeholder?: string;
      maxLength?: number;
      autoComplete?: string;
      defaultValue?: string;
    })
  | (DynamicFormFieldCommon & {
      type: "number";
      placeholder?: string;
      min?: number;
      max?: number;
      step?: number;
      defaultValue?: number | "";
    })
  | (DynamicFormFieldCommon & {
      type: "textarea";
      placeholder?: string;
      rows?: number;
      defaultValue?: string;
    })
  | (DynamicFormFieldCommon & {
      type: "select";
      options: FormSelectOption[];
      placeholder?: string;
      valueType?: "string" | "number";
      /** Option `value` to preselect (must match `options[].value`). */
      defaultValue?: string;
    })
  | (DynamicFormFieldCommon & {
      type: "checkbox";
      defaultValue?: boolean;
    })
  | (DynamicFormFieldCommon & {
      type: "radio";
      options: FormSelectOption[];
      layout?: "vertical" | "horizontal";
      /** Option `value` to preselect. */
      defaultValue?: string;
    })
  | (DynamicFormFieldCommon & {
      type: "hidden";
      defaultValue?: string;
    })
  | (DynamicFormFieldCommon & {
      type: "date" | "time" | "datetime-local" | "month" | "week";
      defaultValue?: string;
    })
  | (DynamicFormFieldCommon & {
      type: "color";
      defaultValue?: string;
    })
  | (DynamicFormFieldCommon & {
      type: "range";
      min?: number;
      max?: number;
      step?: number;
      defaultValue?: number;
    })
  | (DynamicFormFieldCommon & {
      type: "file";
      accept?: string;
    });

export type DynamicFormFieldType = DynamicFormField["type"];

export const DYNAMIC_FORM_BUILTIN_TYPES: readonly DynamicFormFieldType[] = [
  "text",
  "email",
  "url",
  "tel",
  "password",
  "search",
  "number",
  "textarea",
  "select",
  "checkbox",
  "radio",
  "hidden",
  "date",
  "time",
  "datetime-local",
  "month",
  "week",
  "color",
  "range",
  "file",
] as const;

/** Build `defaultValues` for `useForm` from a backend field list. */
export function dynamicFormDefaultValues(fields: DynamicFormField[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    switch (f.type) {
      case "checkbox":
        out[f.name] = f.defaultValue ?? false;
        break;
      case "number":
        out[f.name] = f.defaultValue ?? "";
        break;
      case "hidden":
      case "text":
      case "email":
      case "url":
      case "tel":
      case "password":
      case "search":
      case "textarea":
      case "date":
      case "time":
      case "datetime-local":
      case "month":
      case "week":
      case "color":
        out[f.name] = f.defaultValue ?? "";
        break;
      case "range":
        out[f.name] = f.defaultValue ?? f.min ?? 0;
        break;
      case "select": {
        if (f.defaultValue === undefined) {
          out[f.name] = undefined;
          break;
        }
        if (f.valueType === "number") {
          const n = Number(f.defaultValue);
          out[f.name] = Number.isFinite(n) ? n : undefined;
          break;
        }
        out[f.name] = f.defaultValue;
        break;
      }
      case "radio":
        out[f.name] = f.defaultValue ?? "";
        break;
      case "file":
        out[f.name] = null;
        break;
    }
  }
  return out;
}

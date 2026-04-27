import type { DynamicFormField } from "@repo/ui";
import { DYNAMIC_FORM_BUILTIN_TYPES } from "@repo/ui";
import type { FrmFormDto, FrmInputDto } from "../types";

function isDynamicBuiltinType(t: string): t is DynamicFormField["type"] {
  return (DYNAMIC_FORM_BUILTIN_TYPES as readonly string[]).includes(t);
}

function sortedOptions(input: FrmInputDto) {
  return [...(input.options ?? [])]
    .filter((o) => o.label != null && o.value != null)
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((o) => ({ value: String(o.value), label: String(o.label) }));
}

/**
 * Maps one `frm` input row to {@link DynamicFormField} for {@link FormInputRenderer}.
 * Unknown `inputType` values fall back to `text` so the UI still renders.
 */
export function frmInputToDynamicField(input: FrmInputDto): DynamicFormField {
  const name = input.fieldName;
  const label = input.label;
  const required = Boolean(input.required);
  const placeholder = input.placeholder?.trim() || undefined;
  const type = isDynamicBuiltinType(input.inputType) ? input.inputType : "text";

  const common = {
    name,
    label,
    required,
    disabled: false,
  };

  if (type === "select") {
    return {
      ...common,
      type: "select",
      options: sortedOptions(input),
      placeholder,
    };
  }

  if (type === "radio") {
    return {
      ...common,
      type: "radio",
      options: sortedOptions(input),
      layout: "vertical",
    };
  }

  if (type === "textarea") {
    return { ...common, type: "textarea", placeholder };
  }

  if (type === "number") {
    return { ...common, type: "number", placeholder };
  }

  if (type === "checkbox") {
    return { ...common, type: "checkbox" };
  }

  if (type === "hidden") {
    return { ...common, type: "hidden", defaultValue: "" };
  }

  if (type === "range") {
    return { ...common, type: "range" };
  }

  if (type === "file") {
    return { ...common, type: "file" };
  }

  if (
    type === "date" ||
    type === "time" ||
    type === "datetime-local" ||
    type === "month" ||
    type === "week"
  ) {
    return { ...common, type };
  }

  if (type === "color") {
    return { ...common, type: "color" };
  }

  if (
    type === "text" ||
    type === "email" ||
    type === "url" ||
    type === "tel" ||
    type === "password" ||
    type === "search"
  ) {
    return { ...common, type, placeholder };
  }

  return { ...common, type: "text", placeholder };
}

/** Ordered inputs → dynamic fields for RHF + {@link FormInputRenderer}. */
export function frmFormToDynamicFields(form: FrmFormDto): DynamicFormField[] {
  const inputs = [...(form.inputs ?? [])].sort(
    (a, b) => a.displayOrder - b.displayOrder,
  );
  return inputs.map(frmInputToDynamicField);
}

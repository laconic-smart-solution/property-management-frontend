import type { DynamicFormField, FormSelectOption } from "@repo/ui";
import { DYNAMIC_FORM_BUILTIN_TYPES } from "@repo/ui";
import type { FrmFormDto, FrmInputDto } from "../types";

function isDynamicBuiltinType(t: string): t is DynamicFormField["type"] {
  return (DYNAMIC_FORM_BUILTIN_TYPES as readonly string[]).includes(t);
}

function sortedOptions(input: FrmInputDto): FormSelectOption[] {
  return [...(input.options ?? [])]
    .filter((o) => o.label != null && o.value != null)
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((o) => ({ value: String(o.value), label: String(o.label) }));
}

function inferSelectValueType(opts: FormSelectOption[]): "string" | "number" {
  if (!opts.length) return "string";
  for (const o of opts) {
    const raw = String(o.value).trim();
    if (!raw.length) return "string";
    const n = Number(raw);
    if (!Number.isFinite(n)) return "string";
  }
  return "number";
}

/** Returns `true` / `false` when the stored string clearly means a boolean; otherwise omits default. */
function coerceCheckboxTemplateDefault(raw: string | null | undefined): boolean | undefined {
  if (raw == null) return undefined;
  const v = raw.trim().toLowerCase();
  if (!v.length) return undefined;
  if (["1", "true", "yes", "y", "on"].includes(v)) return true;
  if (["0", "false", "no", "n", "off"].includes(v)) return false;
  return undefined;
}

function coerceNumberTemplateDefault(
  raw: string | null | undefined,
): number | undefined {
  if (raw == null) return undefined;
  const t = raw.trim();
  if (!t.length) return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? n : undefined;
}

function optionValueAllowed(
  opts: FormSelectOption[],
  raw: string | null | undefined,
): string | undefined {
  if (raw == null) return undefined;
  const v = raw.trim();
  if (!v.length) return undefined;
  const allowed = new Set(opts.map((o) => String(o.value)));
  return allowed.has(v) ? v : undefined;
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
  const rawDefault = input.defaultValue;

  const common = {
    name,
    label,
    required,
    disabled: false,
    ...(input.id != null ? { frmInputId: input.id } : {}),
  };

  if (type === "select") {
    const options = sortedOptions(input);
    const valueType = inferSelectValueType(options);
    const chosen = optionValueAllowed(options, rawDefault);
    let defaultValue: string | undefined;
    if (chosen !== undefined) {
      defaultValue = chosen;
    }
    return {
      ...common,
      type: "select",
      options,
      placeholder,
      valueType,
      ...(defaultValue !== undefined ? { defaultValue } : {}),
    };
  }

  if (type === "radio") {
    const options = sortedOptions(input);
    const chosen = optionValueAllowed(options, rawDefault);
    return {
      ...common,
      type: "radio",
      options,
      layout: "vertical",
      ...(chosen !== undefined ? { defaultValue: chosen } : {}),
    };
  }

  if (type === "textarea") {
    const dv =
      rawDefault != null && rawDefault.trim().length > 0 ? rawDefault : undefined;
    return { ...common, type: "textarea", placeholder, ...(dv !== undefined ? { defaultValue: dv } : {}) };
  }

  if (type === "number") {
    const n = coerceNumberTemplateDefault(rawDefault);
    return {
      ...common,
      type: "number",
      placeholder,
      ...(n !== undefined ? { defaultValue: n } : {}),
    };
  }

  if (type === "checkbox") {
    const b = coerceCheckboxTemplateDefault(rawDefault);
    return {
      ...common,
      type: "checkbox",
      ...(b !== undefined ? { defaultValue: b } : {}),
    };
  }

  if (type === "hidden") {
    const dv = rawDefault != null && rawDefault.trim().length > 0 ? rawDefault.trim() : "";
    return { ...common, type: "hidden", defaultValue: dv };
  }

  if (type === "range") {
    const n = coerceNumberTemplateDefault(rawDefault);
    return {
      ...common,
      type: "range",
      ...(n !== undefined ? { defaultValue: n } : {}),
    };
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
    const dv =
      rawDefault != null && rawDefault.trim().length > 0 ? rawDefault.trim() : undefined;
    return { ...common, type, ...(dv !== undefined ? { defaultValue: dv } : {}) };
  }

  if (type === "color") {
    const dv =
      rawDefault != null && rawDefault.trim().length > 0 ? rawDefault.trim() : undefined;
    return { ...common, type: "color", ...(dv !== undefined ? { defaultValue: dv } : {}) };
  }

  if (
    type === "text" ||
    type === "email" ||
    type === "url" ||
    type === "tel" ||
    type === "password" ||
    type === "search"
  ) {
    const dv =
      rawDefault != null && rawDefault.trim().length > 0 ? rawDefault : undefined;
    return { ...common, type, placeholder, ...(dv !== undefined ? { defaultValue: dv } : {}) };
  }

  const dvFallback =
    rawDefault != null && rawDefault.trim().length > 0 ? rawDefault : undefined;
  return { ...common, type: "text", placeholder, ...(dvFallback !== undefined ? { defaultValue: dvFallback } : {}) };
}

/** Ordered inputs → dynamic fields for RHF + {@link FormInputRenderer}. */
export function frmFormToDynamicFields(form: FrmFormDto): DynamicFormField[] {
  const inputs = [...(form.inputs ?? [])].sort(
    (a, b) => a.displayOrder - b.displayOrder,
  );
  return inputs.map(frmInputToDynamicField);
}

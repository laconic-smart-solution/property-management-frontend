import { AxiosError } from "axios";
import type { FrmFormUpsertBody } from "@repo/contract";
import { inputNeedsOptions } from "./frm-template-mappers";

export function frmTemplateErrorMessage(e: unknown): string {
  if (e instanceof AxiosError) {
    return (
      (e.response?.data as { message?: string } | undefined)?.message ||
      e.message
    );
  }
  if (e instanceof Error) return e.message;
  return "Something went wrong";
}

export function validateFrmTemplateUpsert(body: FrmFormUpsertBody): string | null {
  if (!body.name) return "Template name is required.";
  const names = new Set<string>();
  for (const inp of body.inputs) {
    if (!inp.fieldName) return "Each field needs a machine name (field name).";
    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(inp.fieldName)) {
      return `Field name "${inp.fieldName}" must start with a letter or underscore and contain only letters, numbers, and underscores.`;
    }
    if (names.has(inp.fieldName)) return `Duplicate field name: ${inp.fieldName}.`;
    names.add(inp.fieldName);
    if (!inp.label) return `Label is required for field "${inp.fieldName}".`;
    if (inputNeedsOptions(inp.inputType) && inp.options.length === 0) {
      return `Field "${inp.label}" needs at least one option (select/radio).`;
    }
  }
  return null;
}

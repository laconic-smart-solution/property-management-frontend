import { dynamicFormDefaultValues } from "@repo/ui";
import type { FrmFormDto } from "../types";
import { frmFormToDynamicFields } from "./frm-form-to-dynamic-fields";

/** Default values object for all dynamic fields on a template (keys = `fieldName`). */
export function additionalFormDefaultValues(
  frmForm: FrmFormDto | null | undefined,
): Record<string, unknown> {
  if (!frmForm?.inputs?.length) {
    return {};
  }
  return dynamicFormDefaultValues(frmFormToDynamicFields(frmForm));
}

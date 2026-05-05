import type { FrmFormDto } from "../types";

function defaultValuesFingerprint(inputs: FrmFormDto["inputs"] | undefined): string {
  if (!inputs?.length) {
    return "0";
  }
  let h = 5381;
  for (const inp of inputs) {
    const name = inp.fieldName ?? "";
    const dv = inp.defaultValue ?? "";
    for (let i = 0; i < name.length; i++) h = (h * 33) ^ name.charCodeAt(i);
    h = (h * 33) ^ 47;
    for (let i = 0; i < dv.length; i++) h = (h * 33) ^ dv.charCodeAt(i);
    h = (h * 33) ^ 124;
  }
  return (h >>> 0).toString(36);
}

/**
 * Stable key for merging template defaults into RHF (`useEffect`) and remounting field controls
 * when the server revision changes. Handles `updatedAt` as ISO string or odd proxy shapes,
 * and fingerprints `defaultValue`s so default text changes still re-apply if timestamps are missing.
 */
export function getFrmFormRevisionKey(form: FrmFormDto | null | undefined): string {
  if (form?.id == null) {
    return "";
  }
  const u = form.updatedAt;
  let timePart = "";
  if (typeof u === "string") {
    timePart = u;
  } else if (typeof u === "number") {
    timePart = String(u);
  } else if (u != null && typeof u === "object") {
    try {
      timePart = JSON.stringify(u);
    } catch {
      timePart = "";
    }
  }
  const sig = defaultValuesFingerprint(form.inputs);
  return `${form.id}:${timePart}:${sig}`;
}

import { frmFormToDynamicFields, type FrmFormUpsertBody } from "@repo/contract";
import {
  dynamicFormDefaultValues,
  Form,
  FormInputRenderer,
  normalizeEmptyRichHtml,
  ScrollArea,
  useForm,
  useWatch,
} from "@repo/ui";
import type { Dispatch, SetStateAction } from "react";
import { useLayoutEffect, useEffect, useMemo, useRef } from "react";
import {
  frmTemplatePreviewStructuralKey,
  upsertBodyToPreviewDto,
} from "./frm-template-mappers";

type Props = {
  draft: FrmFormUpsertBody;
  setDraft: Dispatch<SetStateAction<FrmFormUpsertBody>>;
};

/** Input types where template default ↔ preview control stay in sync (simple scalar fields). */
function usesPreviewDefaultSync(inputType: string): boolean {
  switch (inputType) {
    case "textarea":
    case "number":
    case "text":
    case "email":
    case "url":
    case "tel":
    case "password":
    case "search":
    case "date":
    case "time":
    case "datetime-local":
    case "month":
    case "week":
    case "color":
      return true;
    default:
      return false;
  }
}

function previewValuesEqual(inputType: string, current: unknown, next: unknown): boolean {
  if (inputType === "number") {
    const ce = current == null || current === "";
    const ne = next == null || next === "";
    if (ce && ne) return true;
    return Number(current) === Number(next);
  }
  return current === next;
}

function formValueFromDraftInput(inp: FrmFormUpsertBody["inputs"][number]): unknown {
  const raw = inp.defaultValue;
  if (inp.inputType === "number") {
    if (raw == null || !String(raw).trim()) return "";
    const n = Number(raw);
    return Number.isFinite(n) ? n : "";
  }
  return raw ?? "";
}

function draftDefaultFromWatched(
  inp: FrmFormUpsertBody["inputs"][number],
  raw: unknown,
): string | null {
  if (inp.inputType === "textarea") {
    const s = typeof raw === "string" ? raw : "";
    const collapsed = normalizeEmptyRichHtml(s);
    return collapsed === "" ? null : collapsed;
  }
  if (inp.inputType === "number") {
    if (raw === "" || raw == null) return null;
    if (typeof raw === "number" && Number.isFinite(raw)) return String(raw);
    const t = String(raw).trim();
    return t.length === 0 ? null : t;
  }
  const s =
    typeof raw === "string"
      ? raw
      : raw == null
        ? ""
        : typeof raw === "number"
          ? String(raw)
          : String(raw);
  const t = s.trim();
  return t.length === 0 ? null : t;
}

/**
 * Preview matches the respondent UI. Typing in the preview (or editing default in the editor)
 * keeps {@link FrmFormUpsertBody.inputs}[].defaultValue in sync for text-like fields, textarea, number, and date-like types.
 */
export function FrmTemplateLivePreview({ draft, setDraft }: Props) {
  const structuralKey = useMemo(() => frmTemplatePreviewStructuralKey(draft), [draft]);

  const previewDto = useMemo(() => upsertBodyToPreviewDto(draft), [draft]);
  const previewFields = useMemo(() => frmFormToDynamicFields(previewDto), [previewDto]);

  const previewForm = useForm<Record<string, unknown>>({
    defaultValues: {},
  });

  const draftRef = useRef(draft);
  draftRef.current = draft;

  const draftDefaultsSignature = useMemo(
    () =>
      JSON.stringify(
        draft.inputs.map((i) => [
          i.fieldName.trim(),
          i.inputType,
          i.defaultValue ?? null,
        ]),
      ),
    [draft.inputs],
  );

  useLayoutEffect(() => {
    const d = draftRef.current;
    const dto = upsertBodyToPreviewDto(d);
    const fields = frmFormToDynamicFields(dto);
    const base = dynamicFormDefaultValues(fields);
    for (const inp of d.inputs) {
      if (inp.inputType !== "textarea") continue;
      const name = inp.fieldName.trim();
      if (!name) continue;
      base[name] = inp.defaultValue ?? "";
    }
    previewForm.reset(base);
  }, [structuralKey, previewForm]);

  /** Editor default → preview (structural key unchanged, e.g. only default value edited). */
  useEffect(() => {
    for (const inp of draftRef.current.inputs) {
      if (!usesPreviewDefaultSync(inp.inputType)) continue;
      const name = inp.fieldName.trim();
      if (!name) continue;
      const next = formValueFromDraftInput(inp);
      const cur = previewForm.getValues(name);
      if (previewValuesEqual(inp.inputType, cur, next)) continue;
      previewForm.setValue(name, next as never, {
        shouldDirty: false,
        shouldValidate: false,
        shouldTouch: false,
      });
    }
  }, [draftDefaultsSignature, previewForm]);

  const watched = useWatch({ control: previewForm.control }) ?? {};

  /** Preview (and controlled defaults) → draft. */
  useEffect(() => {
    const tracked = draftRef.current.inputs
      .filter((i) => usesPreviewDefaultSync(i.inputType))
      .map((i) => i.fieldName.trim())
      .filter(Boolean);

    if (tracked.length === 0) {
      return;
    }

    if (!tracked.every((n) => Object.prototype.hasOwnProperty.call(watched, n))) {
      return;
    }

    setDraft((prev) => {
      let changed = false;
      const nextInputs = prev.inputs.map((inp) => {
        if (!usesPreviewDefaultSync(inp.inputType)) {
          return inp;
        }
        const name = inp.fieldName.trim();
        if (!name) {
          return inp;
        }
        const raw = watched[name];
        const nextVal = draftDefaultFromWatched(inp, raw);
        const prevVal = inp.defaultValue ?? null;
        if (prevVal !== nextVal) {
          changed = true;
          return { ...inp, defaultValue: nextVal };
        }
        return inp;
      });
      return changed ? { ...prev, inputs: nextInputs } : prev;
    });
  }, [watched, setDraft]);

  return (
    <div className="flex h-full min-h-0 flex-col rounded-lg border border-border bg-muted/20">
      <div className="border-b border-border px-4 py-3">
        <h3 className="text-sm font-semibold text-foreground">Live preview</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Values stay in sync with <span className="font-medium text-foreground">Default value</span> in the
          editor—edit either side. Rich text (<span className="font-mono">textarea</span>) defaults are saved when you
          save the template.
        </p>
      </div>
      <ScrollArea className="h-[min(calc(100vh-14rem),720px)]">
        <div className="p-4">
          {previewFields.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Add fields on the left to see how the form will look.
            </p>
          ) : (
            <Form {...previewForm}>
              <div className="space-y-4">
                {previewFields.map((field) => (
                  <FormInputRenderer
                    key={`${structuralKey}::${field.name}`}
                    form={previewForm}
                    field={field}
                    richTextWorkspace
                  />
                ))}
              </div>
            </Form>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

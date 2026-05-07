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

/**
 * Preview matches the respondent UI. For `textarea`, typing here writes {@link FrmFormUpsertBody.inputs}[].defaultValue (saved with Save).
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

  const watched = useWatch({ control: previewForm.control }) ?? {};

  useEffect(() => {
    const names = [...draftRef.current.inputs]
      .filter((i) => i.inputType === "textarea")
      .map((i) => i.fieldName.trim())
      .filter(Boolean);

    if (names.length === 0) {
      return;
    }

    if (!names.every((n) => Object.prototype.hasOwnProperty.call(watched, n))) {
      return;
    }

    setDraft((prev) => {
      let changed = false;
      const nextInputs = prev.inputs.map((inp) => {
        if (inp.inputType !== "textarea") {
          return inp;
        }
        const name = inp.fieldName.trim();
        if (!name) {
          return inp;
        }
        const raw = watched[name];
        const s = typeof raw === "string" ? raw : "";
        const collapsed = normalizeEmptyRichHtml(s);
        const nextVal = collapsed === "" ? null : collapsed;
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
          Edit fields here exactly as respondents will. For rich text (<span className="font-mono">textarea</span>
          ), what you type is saved as the template default when you choose Save on the template.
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

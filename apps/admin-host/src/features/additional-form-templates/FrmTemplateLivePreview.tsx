import { frmFormToDynamicFields, type FrmFormUpsertBody } from "@repo/contract";
import {
  dynamicFormDefaultValues,
  Form,
  FormInputRenderer,
  ScrollArea,
  useForm,
} from "@repo/ui";
import { useEffect, useMemo } from "react";
import { upsertBodyToPreviewDto } from "./frm-template-mappers";

type Props = {
  draft: FrmFormUpsertBody;
};

/**
 * Renders the template as customers would see it; updates whenever `draft` changes.
 */
export function FrmTemplateLivePreview({ draft }: Props) {
  const previewDto = useMemo(() => upsertBodyToPreviewDto(draft), [draft]);
  const previewFields = useMemo(() => frmFormToDynamicFields(previewDto), [previewDto]);
  const previewForm = useForm<Record<string, unknown>>({
    defaultValues: {},
  });

  useEffect(() => {
    previewForm.reset(dynamicFormDefaultValues(previewFields));
  }, [previewFields, previewForm]);

  return (
    <div className="flex h-full min-h-0 flex-col rounded-lg border border-border bg-muted/20">
      <div className="border-b border-border px-4 py-3">
        <h3 className="text-sm font-semibold text-foreground">Live preview</h3>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Updates as you edit. Values here are only for preview and are not saved.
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
                  <FormInputRenderer key={field.name} form={previewForm} field={field} />
                ))}
              </div>
            </Form>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}

import {
  cn,
  FormInputRenderer,
  type FormInputRendererProps,
  type MentionVariable,
  type RichTextWorkspacePdfPreview,
} from "@repo/ui";
import type { ReactNode } from "react";
import { useCallback, useId, useMemo } from "react";
import type { FieldValues, UseFormReturn } from "react-hook-form";
import {
  CONTRACT_ADDITIONAL_FORM_IMAGE_FOLDER,
  type ContractApis,
} from "../api/create-contract-apis";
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
  /** Full-screen rich-text workspace for textarea fields. */
  enableRichTextWorkspace?: boolean;
  /** Lily APIs instance used for image upload when workspace is enabled. */
  apis?: ContractApis;
  onUploadImage?: (file: File) => Promise<string>;
  /**
   * When set with `apis`, textarea workspace offers “Preview PDF” using saved answers
   * plus this field’s current draft.
   */
  contractIdForPdfPreview?: number | null;
  /**
   * @-mention variables available in textarea fields. Selecting a variable inserts a
   * non-editable chip that the backend resolves to a live contract value at PDF time.
   */
  mentionVariables?: MentionVariable[];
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
  enableRichTextWorkspace = true,
  apis,
  onUploadImage: onUploadImageProp,
  contractIdForPdfPreview,
  mentionVariables,
}: DynamicAdditionalFormSectionProps<T>) {
  const headingId = useId();
  const fields = useMemo(
    () => (frmForm ? frmFormToDynamicFields(frmForm) : []),
    [frmForm],
  );
  const instanceKey = frmForm ? getFrmFormRevisionKey(frmForm) : "";

  const onUploadImage = useCallback(
    (file: File) => {
      if (onUploadImageProp) {
        return onUploadImageProp(file);
      }
      if (!apis) {
        return Promise.reject(new Error("Image upload is not configured for this form."));
      }
      return apis.uploadImageFile(file, CONTRACT_ADDITIONAL_FORM_IMAGE_FOLDER);
    },
    [apis, onUploadImageProp],
  );

  if (!frmForm || fields.length === 0) {
    return null;
  }

  const richTextWorkspace = enableRichTextWorkspace;
  const canUploadImages = Boolean(apis || onUploadImageProp);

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
        {fields.map((field) => {
          const pdfPreview: RichTextWorkspacePdfPreview | undefined =
            apis &&
            contractIdForPdfPreview != null &&
            contractIdForPdfPreview > 0 &&
            field.frmInputId != null &&
            field.frmInputId > 0 &&
            field.type === "textarea"
              ? {
                  fetchPreviewPdf: (draftHtml, pdfOptions) =>
                    apis.previewAdditionalFormPdf(contractIdForPdfPreview, {
                      overrides: [{ inputId: field.frmInputId!, value: draftHtml }],
                      pageSize: pdfOptions?.pageSize,
                    }),
                }
              : undefined;

          return (
          <FormInputRenderer<T>
            key={`${instanceKey}:${field.name}`}
            form={form}
            field={field}
            fallbackRender={fallbackRender}
            richTextWorkspace={richTextWorkspace && field.type === "textarea"}
            onUploadImage={
              richTextWorkspace && canUploadImages && field.type === "textarea"
                ? onUploadImage
                : undefined
            }
            richTextWorkspacePdfPreview={pdfPreview}
            mentionVariables={
              richTextWorkspace && field.type === "textarea" ? mentionVariables : undefined
            }
          />
          );
        })}
      </div>
    </section>
  );
}

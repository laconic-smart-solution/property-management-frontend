import { Maximize2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { cn } from "../../lib/utils";
import {
  normalizeRichTextLayoutHtml,
  WORKSPACE_LAYOUT_CANVAS_WIDTH,
} from "../../lib/rich-text-layout-html";
import { normalizeEmptyRichHtml } from "../../lib/sanitize-rich-text-html";
import { RichTextAnswerDisplay } from "../rich-text/RichTextAnswerDisplay";
import { RichTextEditor } from "../rich-text/RichTextEditor";
import { dismissActiveMentionSuggestion } from "../rich-text/mention/createMentionSuggestion";
import type { MentionVariable } from "../rich-text/mention/types";
import {
  RichTextWorkspaceSheet,
  type RichTextWorkspacePdfPreview,
} from "../rich-text/RichTextWorkspaceSheet";
import { Button } from "../ui/button";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../ui/form";

const LONG_HTML_CHAR_THRESHOLD = 800;

function isLongRichHtml(html: string): boolean {
  const t = (html ?? "").trim();
  if (t.length >= LONG_HTML_CHAR_THRESHOLD) return true;
  return /<img\b/i.test(t);
}

export type FormRichTextWithWorkspaceProps<T extends FieldValues> = {
  form: UseFormReturn<T>;
  name: Path<T>;
  label: ReactNode;
  required?: boolean;
  wrapperClassName?: string;
  labelClassName?: string;
  placeholder?: string;
  disabled?: boolean;
  onUploadImage?: (file: File) => Promise<string>;
  /** When set, workspace header shows “Preview PDF” (e.g. contract additional-form export). */
  workspacePdfPreview?: RichTextWorkspacePdfPreview;
  /** @-mention variables available inside the inline editor and full-screen workspace. */
  mentionVariables?: MentionVariable[];
};

/** Rich HTML field with compact editor and full-screen workspace sheet. */
export function FormRichTextWithWorkspace<T extends FieldValues>({
  form,
  name,
  label,
  required,
  wrapperClassName,
  labelClassName,
  placeholder,
  disabled,
  onUploadImage,
  workspacePdfPreview,
  mentionVariables,
}: FormRichTextWithWorkspaceProps<T>) {
  const [workspaceOpen, setWorkspaceOpen] = useState(false);

  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field, fieldState }) => {
        const value = typeof field.value === "string" ? field.value : "";
        const hasContent = normalizeEmptyRichHtml(value) !== "";
        const collapseInline = hasContent && isLongRichHtml(value);

        return (
          <FormItem className={cn(wrapperClassName)}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <FormLabel className={cn("text-foreground", labelClassName)}>
                {label}
                {required ? <span className="text-destructive"> *</span> : null}
              </FormLabel>
              <Button
                type="button"
                variant="link"
                size="sm"
                className="h-auto gap-1 px-0 text-xs font-medium"
                disabled={disabled}
                onClick={() => setWorkspaceOpen(true)}
              >
                <Maximize2 className="size-3.5" />
                Edit in workspace
              </Button>
            </div>
            <p className="text-muted-foreground text-xs">
              Opens a full-page editor. Click an image to resize (corner handles) or align it; changes
              save when you click Done.
            </p>
            <FormControl>
              {collapseInline ? (
                <div
                  className={cn(
                    "mt-2 overflow-hidden rounded-lg border border-border bg-muted/30 px-3 py-2",
                    fieldState.error ? "border-destructive" : "",
                  )}
                >
                  <RichTextAnswerDisplay content={value} mode="rich" />
                </div>
              ) : (
                <RichTextEditor
                  value={value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  disabled={disabled}
                  invalid={Boolean(fieldState.error)}
                  placeholder={placeholder}
                  onUploadImage={onUploadImage}
                  className="mt-2"
                  mentionVariables={workspaceOpen ? undefined : mentionVariables}
                />
              )}
            </FormControl>
            <FormMessage className="text-xs" />
            <RichTextWorkspaceSheet
              open={workspaceOpen}
              onOpenChange={(open) => {
                if (!open) {
                  dismissActiveMentionSuggestion();
                }
                if (!open && typeof field.value === "string" && field.value.trim()) {
                  field.onChange(
                    normalizeRichTextLayoutHtml(field.value, {
                      canvasWidth: WORKSPACE_LAYOUT_CANVAS_WIDTH,
                    }),
                  );
                }
                setWorkspaceOpen(open);
              }}
              title={typeof label === "string" ? label : "Edit answer"}
              value={value}
              onChange={field.onChange}
              onUploadImage={onUploadImage}
              disabled={disabled}
              placeholder={placeholder}
              mentionVariables={mentionVariables}
              pdfPreview={
                workspacePdfPreview
                  ? {
                      fetchPreviewPdf: (draftHtml, options) =>
                        workspacePdfPreview.fetchPreviewPdf(
                          normalizeRichTextLayoutHtml(draftHtml, {
                            canvasWidth: WORKSPACE_LAYOUT_CANVAS_WIDTH,
                          }),
                          options,
                        ),
                    }
                  : undefined
              }
            />
          </FormItem>
        );
      }}
    />
  );
}

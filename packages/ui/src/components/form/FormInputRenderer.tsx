import type { ReactNode } from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { cn } from "../../lib/utils";
import type { RichTextWorkspacePdfPreview } from "../rich-text/RichTextWorkspaceSheet";
import type { MentionVariable } from "../rich-text/mention/types";
import { FormControl, FormField, FormItem } from "../ui/form";
import type { DynamicFormField } from "./dynamic-form-schema";
import { FormCheckbox } from "./FormCheckbox";
import { FormFileInput } from "./FormFileInput";
import { FormRadioGroup } from "./FormRadioGroup";
import { FormRichText } from "./FormRichText";
import { FormRichTextWithWorkspace } from "./FormRichTextWithWorkspace";
import { FormSelect } from "./FormSelect";
import { FormTextInput } from "./FormTextInput";

export type FormInputRendererProps<T extends FieldValues> = {
  form: UseFormReturn<T>;
  field: DynamicFormField;
  /** Use full-screen workspace for `textarea` fields (rich HTML). */
  richTextWorkspace?: boolean;
  onUploadImage?: (file: File) => Promise<string>;
  /** When set with `richTextWorkspace`, enables PDF preview in the full-screen workspace. */
  richTextWorkspacePdfPreview?: RichTextWorkspacePdfPreview;
  /**
   * When set with `richTextWorkspace`, typing `@` opens a picker offering these variables.
   * Selected values are inserted as non-editable chips that the backend resolves at PDF time.
   */
  mentionVariables?: MentionVariable[];
  /**
   * Escape hatch for app-specific backend `type` strings before expanding this package.
   * Return non-null to skip built-in rendering.
   */
  fallbackRender?: (ctx: {
    form: UseFormReturn<T>;
    field: DynamicFormField;
  }) => ReactNode | null;
};

function FieldHint({ text }: { text: string }) {
  return <p className="text-muted-foreground text-sm">{text}</p>;
}

/**
 * Maps a single {@link DynamicFormField} (from JSON) to the matching repo-ui `Form*` control.
 * Compose with `dynamicFormDefaultValues` + `useForm` for a Google-Form-style flow.
 */
export function FormInputRenderer<T extends FieldValues>({
  form,
  field,
  fallbackRender,
  richTextWorkspace = false,
  onUploadImage,
  richTextWorkspacePdfPreview,
  mentionVariables,
}: FormInputRendererProps<T>) {
  const custom = fallbackRender?.({ form, field });
  if (custom != null) {
    return custom;
  }

  const name = field.name as Path<T>;
  const hint = field.description ? <FieldHint text={field.description} /> : null;

  switch (field.type) {
    case "hidden":
      return (
        <FormField
          control={form.control}
          name={name}
          render={({ field: rhf }) => (
            <FormItem className="sr-only">
              <FormControl>
                <input
                  type="hidden"
                  name={rhf.name}
                  ref={rhf.ref}
                  onBlur={rhf.onBlur}
                  value={rhf.value ?? field.defaultValue ?? ""}
                  onChange={(e) => rhf.onChange(e.target.value)}
                />
              </FormControl>
            </FormItem>
          )}
        />
      );

    case "text":
    case "email":
    case "url":
    case "tel":
    case "password":
    case "search":
      return (
        <div className={cn("space-y-1", field.wrapperClassName)}>
          {hint}
          <FormTextInput
            form={form}
            name={name}
            label={field.label}
            type={field.type}
            required={field.required}
            disabled={field.disabled}
            placeholder={field.placeholder}
            maxLength={field.maxLength}
            autoComplete={field.autoComplete}
          />
        </div>
      );

    case "number":
      return (
        <div className={cn("space-y-1", field.wrapperClassName)}>
          {hint}
          <FormTextInput
            form={form}
            name={name}
            label={field.label}
            type="number"
            required={field.required}
            disabled={field.disabled}
            placeholder={field.placeholder}
            min={field.min}
            max={field.max}
            step={field.step}
          />
        </div>
      );

    case "textarea":
      return (
        <div className={cn("space-y-1", field.wrapperClassName)}>
          {hint}
          {richTextWorkspace ? (
            <FormRichTextWithWorkspace
              form={form}
              name={name}
              label={field.label}
              placeholder={field.placeholder}
              required={field.required}
              disabled={field.disabled}
              onUploadImage={onUploadImage}
              workspacePdfPreview={richTextWorkspacePdfPreview}
              mentionVariables={mentionVariables}
            />
          ) : (
            <FormRichText
              form={form}
              name={name}
              label={field.label}
              placeholder={field.placeholder}
              required={field.required}
              disabled={field.disabled}
            />
          )}
        </div>
      );

    case "select":
      return (
        <div className={cn("space-y-1", field.wrapperClassName)}>
          {hint}
          <FormSelect
            form={form}
            name={name}
            label={field.label}
            options={field.options}
            placeholder={field.placeholder}
            required={field.required}
            disabled={field.disabled}
            valueType={field.valueType ?? "string"}
          />
        </div>
      );

    case "checkbox":
      return (
        <FormCheckbox
          form={form}
          name={name}
          label={field.label}
          description={field.description}
          required={field.required}
          disabled={field.disabled}
          wrapperClassName={field.wrapperClassName}
        />
      );

    case "radio":
      return (
        <div className={cn("space-y-1", field.wrapperClassName)}>
          {hint}
          <FormRadioGroup
            form={form}
            name={name}
            label={field.label}
            options={field.options}
            required={field.required}
            disabled={field.disabled}
            layout={field.layout ?? "vertical"}
          />
        </div>
      );

    case "date":
    case "time":
    case "datetime-local":
    case "month":
    case "week":
      return (
        <div className={cn("space-y-1", field.wrapperClassName)}>
          {hint}
          <FormTextInput
            form={form}
            name={name}
            label={field.label}
            type={field.type}
            required={field.required}
            disabled={field.disabled}
          />
        </div>
      );

    case "color":
      return (
        <div className={cn("space-y-1", field.wrapperClassName)}>
          {hint}
          <FormTextInput
            form={form}
            name={name}
            label={field.label}
            type="color"
            required={field.required}
            disabled={field.disabled}
            className="h-10 w-full max-w-[120px] cursor-pointer p-1"
          />
        </div>
      );

    case "range":
      return (
        <div className={cn("space-y-1", field.wrapperClassName)}>
          {hint}
          <FormTextInput
            form={form}
            name={name}
            label={field.label}
            type="range"
            required={field.required}
            disabled={field.disabled}
            min={field.min}
            max={field.max}
            step={field.step}
          />
        </div>
      );

    case "file":
      return (
        <div className={cn("space-y-1", field.wrapperClassName)}>
          {hint}
          <FormFileInput
            form={form}
            name={name}
            label={field.label}
            accept={field.accept}
            required={field.required}
            disabled={field.disabled}
          />
        </div>
      );
  }
}

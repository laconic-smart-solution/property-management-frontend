import { ImageIcon, Upload, X } from "lucide-react";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type ReactNode,
} from "react";
import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { cn } from "../../lib/utils";
import { Button } from "../ui/button";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../ui/form";

type FileValue = File | null;

function useObjectUrl(file: File | null | undefined): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file || !file.type.startsWith("image/")) {
      setUrl(null);
      return;
    }
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => {
      URL.revokeObjectURL(u);
    };
  }, [file]);
  return url;
}

type ImageDropzoneBodyProps = {
  id: string;
  file: FileValue;
  onFileChange: (f: FileValue) => void;
  accept: string;
  maxFileSizeBytes: number;
  disabled?: boolean;
  dropzoneClassName?: string;
  onValidationError: (message: string | null) => void;
  /** Shown when `file` is empty (e.g. after upload stored the URL elsewhere). */
  remoteUrl?: string | null;
  onClearRemote?: () => void;
  /**
   * When set, used instead of a raw {@code <img src>} for {@link remoteUrl} (e.g. JWT-protected file API URLs).
   */
  renderRemotePreview?: (remoteUrl: string) => ReactNode;
};

function ImageDropzoneBody({
  id,
  file,
  onFileChange,
  accept,
  maxFileSizeBytes,
  disabled,
  dropzoneClassName,
  onValidationError,
  remoteUrl,
  onClearRemote,
  renderRemotePreview,
}: ImageDropzoneBodyProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const previewUrl = useObjectUrl(file);
  const remote = remoteUrl?.trim() ?? "";
  const hasRemotePreview = !previewUrl && remote.length > 0;

  const pickFile = useCallback(
    (next: File | null) => {
      onValidationError(null);
      if (!next) {
        onFileChange(null);
        return;
      }
      if (next.size > maxFileSizeBytes) {
        onValidationError(
          `File is too large (max ${Math.round(maxFileSizeBytes / (1024 * 1024))} MB).`,
        );
        return;
      }
      onFileChange(next);
    },
    [maxFileSizeBytes, onFileChange, onValidationError],
  );

  const onInputChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0] ?? null;
      pickFile(f);
      e.target.value = "";
    },
    [pickFile],
  );

  const onDragOver = useCallback((e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const onDragEnter = useCallback((e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const onDragLeave = useCallback((e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const onDrop = useCallback(
    (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      if (disabled) return;
      const f = e.dataTransfer.files?.[0] ?? null;
      pickFile(f);
    },
    [disabled, pickFile],
  );

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={accept}
        className="sr-only"
        disabled={disabled}
        onChange={onInputChange}
      />
      <div
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onClick={() => !disabled && inputRef.current?.click()}
        onDragOver={onDragOver}
        onDragEnter={onDragEnter}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        className={cn(
          "relative flex min-h-[140px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-input bg-muted/30 px-4 py-6 text-center transition-colors",
          isDragging && "border-primary bg-primary/5",
          disabled && "cursor-not-allowed opacity-60",
          dropzoneClassName,
        )}
      >
        {previewUrl ? (
          <div className="relative w-full max-w-full">
            <img
              src={previewUrl}
              alt=""
              className="mx-auto max-h-40 w-auto max-w-full rounded-md object-contain"
            />
            {!disabled ? (
              <Button
                type="button"
                size="icon"
                variant="secondary"
                className="absolute right-1 top-1 size-8"
                onClick={(e) => {
                  e.stopPropagation();
                  pickFile(null);
                }}
                aria-label="Remove image"
              >
                <X className="size-4" />
              </Button>
            ) : null}
          </div>
        ) : hasRemotePreview ? (
          <div className="relative w-full max-w-full">
            {renderRemotePreview ? (
              renderRemotePreview(remote)
            ) : (
              <img
                src={remote}
                alt=""
                className="mx-auto max-h-40 w-auto max-w-full rounded-md object-contain"
              />
            )}
            {!disabled && onClearRemote ? (
              <Button
                type="button"
                size="icon"
                variant="secondary"
                className="absolute right-1 top-1 size-8"
                onClick={(e) => {
                  e.stopPropagation();
                  onClearRemote();
                }}
                aria-label="Remove image"
              >
                <X className="size-4" />
              </Button>
            ) : null}
          </div>
        ) : (
          <>
            <div className="flex size-10 items-center justify-center rounded-full bg-muted">
              {isDragging ? (
                <Upload className="size-5 text-primary" />
              ) : (
                <ImageIcon className="size-5 text-muted-foreground" />
              )}
            </div>
            <div className="text-sm text-foreground">
              <span className="font-medium">Drag and drop</span>
              <span className="text-muted-foreground"> or click to choose</span>
            </div>
            <p className="text-xs text-muted-foreground">
              Images only{accept !== "image/*" ? ` (${accept})` : ""}
            </p>
          </>
        )}
      </div>
      {file ? (
        <p className="truncate text-center text-xs text-muted-foreground">
          {file.name}
        </p>
      ) : null}
    </div>
  );
}

/** Controlled image dropzone (no RHF) — same look as {@link FormImageInput}. */
export type ImageDropzoneProps = {
  label: ReactNode;
  /** Existing image URL / data-URL shown when no local file is staged. */
  remoteUrl?: string | null;
  /** Called with a data-URL after pick, or `""` when cleared. */
  onRemoteUrlChange: (url: string) => void;
  accept?: string;
  maxFileSizeBytes?: number;
  dropzoneClassName?: string;
  wrapperClassName?: string;
  labelClassName?: string;
  disabled?: boolean;
  required?: boolean;
  renderRemotePreview?: (remoteUrl: string) => ReactNode;
};

export function ImageDropzone({
  label,
  remoteUrl,
  onRemoteUrlChange,
  accept = "image/*",
  maxFileSizeBytes = 10 * 1024 * 1024,
  dropzoneClassName,
  wrapperClassName,
  labelClassName,
  disabled,
  required,
  renderRemotePreview,
}: ImageDropzoneProps) {
  const id = useId();
  const [error, setError] = useState<string | null>(null);

  const readFileAsDataUrl = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      onRemoteUrlChange(result);
    };
    reader.onerror = () => setError("Could not read image file.");
    reader.readAsDataURL(file);
  }, [onRemoteUrlChange]);

  return (
    <div className={cn("space-y-2", wrapperClassName)}>
      <label htmlFor={id} className={cn("text-sm font-medium text-foreground", labelClassName)}>
        {label}
        {required ? <span className="text-destructive"> *</span> : null}
      </label>
      <ImageDropzoneBody
        id={id}
        file={null}
        onFileChange={(f) => {
          setError(null);
          if (!f) {
            onRemoteUrlChange("");
            return;
          }
          readFileAsDataUrl(f);
        }}
        accept={accept}
        maxFileSizeBytes={maxFileSizeBytes}
        disabled={disabled}
        dropzoneClassName={dropzoneClassName}
        remoteUrl={remoteUrl}
        onClearRemote={() => onRemoteUrlChange("")}
        renderRemotePreview={renderRemotePreview}
        onValidationError={setError}
      />
      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

export type FormImageInputProps<T extends FieldValues> = {
  form: UseFormReturn<T>;
  name: Path<T>;
  label: ReactNode;
  accept?: string;
  /** Default 10 MiB */
  maxFileSizeBytes?: number;
  wrapperClassName?: string;
  labelClassName?: string;
  dropzoneClassName?: string;
  disabled?: boolean;
  required?: boolean;
  /**
   * When the field value is not a `File` (e.g. after upload), show this URL in the dropzone.
   * Typical pattern: bind to `seller.logoUrl` while `name` is `seller.logoFile`.
   */
  remoteUrl?: string | null;
  /** Clears `remoteUrl` in parent state when user removes the preview. */
  onClearRemote?: () => void;
  /** See {@link ImageDropzoneBodyProps.renderRemotePreview}. */
  renderRemotePreview?: (remoteUrl: string) => ReactNode;
};

export function FormImageInput<T extends FieldValues>({
  form,
  name,
  label,
  accept = "image/*",
  maxFileSizeBytes = 10 * 1024 * 1024,
  wrapperClassName,
  labelClassName,
  dropzoneClassName,
  disabled,
  required,
  remoteUrl,
  onClearRemote,
  renderRemotePreview,
}: FormImageInputProps<T>) {
  const id = useId();

  return (
    <FormField
      control={form.control}
      name={name}
      render={({ field }) => (
        <FormItem className={cn(wrapperClassName)}>
          <FormLabel className={cn("text-foreground", labelClassName)}>
            {label}
            {required ? <span className="text-destructive"> *</span> : null}
          </FormLabel>
          <FormControl>
            <ImageDropzoneBody
              id={id}
              file={(field.value as FileValue) ?? null}
              onFileChange={(f) => {
                field.onChange(f);
              }}
              accept={accept}
              maxFileSizeBytes={maxFileSizeBytes}
              disabled={disabled}
              dropzoneClassName={dropzoneClassName}
              remoteUrl={remoteUrl}
              onClearRemote={onClearRemote}
              renderRemotePreview={renderRemotePreview}
              onValidationError={(msg) => {
                if (msg) {
                  form.setError(name, { type: "validate", message: msg });
                } else {
                  form.clearErrors(name);
                }
              }}
            />
          </FormControl>
          <FormMessage className="text-xs" />
        </FormItem>
      )}
    />
  );
}

import type { FrmFormUpsertBody } from "@repo/contract";
import { useRef, useState, type Dispatch, type SetStateAction } from "react";
import {
  Button,
  Checkbox,
  Input,
  Label,
  normalizeEmptyRichHtml,
  normalizeRichTextLayoutHtml,
  RichTextAnswerDisplay,
  RichTextEditor,
  RichTextWorkspaceSheet,
  ScrollArea,
  WORKSPACE_LAYOUT_CANVAS_WIDTH,
} from "@repo/ui";
import { ChevronDown, ChevronUp, Maximize2, Plus, Trash2 } from "lucide-react";
import { defaultInputRow, inputNeedsOptions, nextAutoFieldName } from "./frm-template-mappers";

type Props = {
  draft: FrmFormUpsertBody;
  setDraft: Dispatch<SetStateAction<FrmFormUpsertBody>>;
};

type OptionRow = FrmFormUpsertBody["inputs"][number]["options"][number];
const ALLOWED_INPUT_TYPES = [
  "text",
  "textarea",
  "number",
  "select",
  "checkbox",
  "radio",
  "date",
] as const;

function reindexOptions(rows: OptionRow[]): OptionRow[] {
  return rows.map((o, idx) => ({ ...o, displayOrder: idx }));
}

function sortedUpsertOptions(options: OptionRow[]): OptionRow[] {
  return [...options].sort((a, b) => a.displayOrder - b.displayOrder);
}

function patchInputDefault(
  setDraft: Dispatch<SetStateAction<FrmFormUpsertBody>>,
  fieldIndex: number,
  defaultValue: string | null,
) {
  setDraft((d) => ({
    ...d,
    inputs: d.inputs.map((inp, j) =>
      j === fieldIndex ? { ...inp, defaultValue } : inp,
    ),
  }));
}

const LONG_HTML_CHAR_THRESHOLD = 800;

function isLongRichHtml(html: string): boolean {
  const t = (html ?? "").trim();
  if (t.length >= LONG_HTML_CHAR_THRESHOLD) return true;
  return /<img\b/i.test(t);
}

function commitTextareaTemplateDefault(
  setDraft: Dispatch<SetStateAction<FrmFormUpsertBody>>,
  fieldIndex: number,
  html: string,
) {
  const collapsed = normalizeEmptyRichHtml(html);
  patchInputDefault(setDraft, fieldIndex, collapsed === "" ? null : collapsed);
}

function TemplateTextareaDefaultEditor({
  row,
  fieldIndex,
  setDraft,
}: {
  row: FrmFormUpsertBody["inputs"][number];
  fieldIndex: number;
  setDraft: Dispatch<SetStateAction<FrmFormUpsertBody>>;
}) {
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const value = row.defaultValue ?? "";
  const latestHtmlRef = useRef(value);
  latestHtmlRef.current = value;
  const hasContent = normalizeEmptyRichHtml(value) !== "";
  const collapseInline = hasContent && isLongRichHtml(value);

  return (
    <div className="space-y-1.5 sm:col-span-2">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <Label className="text-xs">Rich text starting content</Label>
        <Button
          type="button"
          variant="link"
          size="sm"
          className="h-auto gap-1 px-0 text-xs font-medium"
          onClick={() => setWorkspaceOpen(true)}
        >
          <Maximize2 className="size-3.5" aria-hidden />
          Edit in workspace
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Edit here or in the <strong className="font-medium text-foreground">Live preview</strong>—defaults
        stay in sync. Saved with the template as HTML.
      </p>
      {collapseInline ? (
        <div className="mt-2 overflow-hidden rounded-lg border border-border bg-muted/30 px-3 py-2">
          <RichTextAnswerDisplay content={value} mode="rich" />
        </div>
      ) : (
        <RichTextEditor
          value={value}
          onChange={(html) => commitTextareaTemplateDefault(setDraft, fieldIndex, html)}
          placeholder="Optional default answer…"
          className="mt-2"
        />
      )}
      <RichTextWorkspaceSheet
        open={workspaceOpen}
        onOpenChange={(open) => {
          const v = latestHtmlRef.current;
          if (!open && typeof v === "string" && v.trim()) {
            commitTextareaTemplateDefault(
              setDraft,
              fieldIndex,
              normalizeRichTextLayoutHtml(v, {
                canvasWidth: WORKSPACE_LAYOUT_CANVAS_WIDTH,
              }),
            );
          }
          setWorkspaceOpen(open);
        }}
        title="Rich text starting content"
        value={value}
        onChange={(html) => commitTextareaTemplateDefault(setDraft, fieldIndex, html)}
        placeholder="Optional default answer…"
      />
    </div>
  );
}

function TemplateDefaultEditor({
  row,
  fieldIndex,
  setDraft,
}: {
  row: FrmFormUpsertBody["inputs"][number];
  fieldIndex: number;
  setDraft: Dispatch<SetStateAction<FrmFormUpsertBody>>;
}) {
  const controlClass =
    "border-input bg-background ring-offset-background focus-visible:ring-ring flex h-9 w-full rounded-md border px-3 py-1 text-sm shadow-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none";

  if (row.inputType === "checkbox") {
    return (
      <div className="space-y-1.5 sm:col-span-2">
        <Label className="text-xs">Default value (optional)</Label>
        <p className="text-xs text-muted-foreground">
          Prefills the checkbox when someone opens a form that uses this template.
        </p>
        <select
          className={controlClass}
          value={
            row.defaultValue === "true"
              ? "true"
              : row.defaultValue === "false"
                ? "false"
                : ""
          }
          onChange={(e) => {
            const v = e.target.value;
            patchInputDefault(setDraft, fieldIndex, v === "" ? null : v);
          }}
        >
          <option value="">No default</option>
          <option value="true">Checked (yes)</option>
          <option value="false">Unchecked (no)</option>
        </select>
      </div>
    );
  }

  if (row.inputType === "select" || row.inputType === "radio") {
    const opts = sortedUpsertOptions(row.options);
    return (
      <div className="space-y-1.5 sm:col-span-2">
        <Label className="text-xs">Default selection (optional)</Label>
        {opts.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Add at least one option above, then choose a default.
          </p>
        ) : (
          <select
            className={controlClass}
            value={row.defaultValue ?? ""}
            onChange={(e) => {
              const v = e.target.value;
              patchInputDefault(setDraft, fieldIndex, v === "" ? null : v);
            }}
          >
            <option value="">No default</option>
            {opts.map((o, oi) => (
              <option key={`def-${fieldIndex}-${oi}-${o.value}`} value={o.value}>
                {o.label || o.value} ({o.value})
              </option>
            ))}
          </select>
        )}
      </div>
    );
  }

  if (row.inputType === "textarea") {
    return (
      <TemplateTextareaDefaultEditor row={row} fieldIndex={fieldIndex} setDraft={setDraft} />
    );
  }

  if (row.inputType === "number") {
    return (
      <div className="space-y-1.5 sm:col-span-2">
        <Label className="text-xs">Default value (optional)</Label>
        <Input
          value={row.defaultValue ?? ""}
          onChange={(e) => {
            const v = e.target.value;
            patchInputDefault(setDraft, fieldIndex, v.trim() ? v.trim() : null);
          }}
          inputMode="decimal"
          className="font-mono text-sm"
          placeholder="e.g. 0"
        />
      </div>
    );
  }

  if (row.inputType === "date") {
    return (
      <div className="space-y-1.5 sm:col-span-2">
        <Label className="text-xs">Default date (optional)</Label>
        <Input
          type="date"
          value={row.defaultValue ?? ""}
          onChange={(e) => {
            const v = e.target.value;
            patchInputDefault(setDraft, fieldIndex, v.trim() ? v : null);
          }}
          className="text-sm"
        />
      </div>
    );
  }

  return (
    <div className="space-y-1.5 sm:col-span-2">
      <Label className="text-xs">Default value (optional)</Label>
      <Input
        value={row.defaultValue ?? ""}
        onChange={(e) => {
          const v = e.target.value;
          patchInputDefault(setDraft, fieldIndex, v.trim() ? v : null);
        }}
        placeholder="Shown pre-filled when the form opens"
        className="text-sm"
      />
    </div>
  );
}

function SelectOrRadioOptionsEditor({
  fieldIndex,
  options,
  setDraft,
}: {
  fieldIndex: number;
  options: OptionRow[];
  setDraft: Dispatch<SetStateAction<FrmFormUpsertBody>>;
}) {
  const rows = [...options].sort((a, b) => a.displayOrder - b.displayOrder);

  function patchOptions(next: OptionRow[]) {
    const indexed = reindexOptions(next);
    setDraft((d) => ({
      ...d,
      inputs: d.inputs.map((inp, j) =>
        j === fieldIndex ? { ...inp, options: indexed } : inp,
      ),
    }));
  }

  return (
    <div className="space-y-2 sm:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label className="text-xs">Options</Label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 gap-1 text-xs"
          onClick={() =>
            patchOptions([
              ...rows,
              { label: "", value: "", displayOrder: rows.length },
            ])
          }
        >
          <Plus className="size-3.5" aria-hidden />
          Add option
        </Button>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-md border border-dashed border-border bg-muted/20 px-3 py-4 text-center text-xs text-muted-foreground">
          No options yet. Use &quot;Add option&quot; to add choices for this field.
        </p>
      ) : (
        <ul className="space-y-2">
          {rows.map((opt, oi) => (
            <li
              key={`opt-${fieldIndex}-${oi}-${opt.displayOrder}`}
              className="rounded-lg border border-border bg-background p-3 shadow-sm"
            >
              <div className="flex flex-wrap items-end gap-2">
                <div className="grid min-w-0 flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label className="text-xs font-normal text-muted-foreground">Label</Label>
                    <Input
                      value={opt.label}
                      onChange={(e) => {
                        const v = e.target.value;
                        patchOptions(
                          rows.map((r, k) => (k === oi ? { ...r, label: v } : r)),
                        );
                      }}
                      placeholder="Shown to users"
                      className="text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs font-normal text-muted-foreground">Value</Label>
                    <Input
                      value={opt.value}
                      onChange={(e) => {
                        const v = e.target.value;
                        patchOptions(
                          rows.map((r, k) => (k === oi ? { ...r, value: v } : r)),
                        );
                      }}
                      placeholder="Stored value"
                      className="font-mono text-sm"
                    />
                  </div>
                </div>
                <div className="flex shrink-0 gap-0.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-9"
                    disabled={oi === 0}
                    onClick={() => {
                      if (oi === 0) return;
                      const next = [...rows];
                      const t = next[oi - 1];
                      next[oi - 1] = next[oi]!;
                      next[oi] = t!;
                      patchOptions(next);
                    }}
                    aria-label="Move option up"
                  >
                    <ChevronUp className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-9"
                    disabled={oi === rows.length - 1}
                    onClick={() => {
                      if (oi >= rows.length - 1) return;
                      const next = [...rows];
                      const t = next[oi + 1];
                      next[oi + 1] = next[oi]!;
                      next[oi] = t!;
                      patchOptions(next);
                    }}
                    aria-label="Move option down"
                  >
                    <ChevronDown className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-9 text-destructive"
                    onClick={() => patchOptions(rows.filter((_, k) => k !== oi))}
                    aria-label="Remove option"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function FrmTemplateFieldBuilder({ draft, setDraft }: Props) {
  return (
    <ScrollArea className="h-[min(calc(100vh-14rem),720px)] pr-3">
      <div className="space-y-4 pb-4">
        <div className="space-y-2">
          <Label htmlFor="frm-template-name">Template name</Label>
          <Input
            id="frm-template-name"
            value={draft.name}
            onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
            placeholder="e.g. Service onboarding questionnaire"
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <Label className="text-foreground">Fields</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1"
            onClick={() =>
              setDraft((d) => {
                const idx = d.inputs.length;
                return {
                  ...d,
                  inputs: [
                    ...d.inputs,
                    {
                      ...defaultInputRow(idx),
                      fieldName: nextAutoFieldName(d.inputs),
                    },
                  ],
                };
              })
            }
          >
            <Plus className="size-3.5" aria-hidden />
            Add field
          </Button>
        </div>

        {draft.inputs.length === 0 ? (
          <p className="rounded-md border border-dashed border-border bg-muted/20 px-3 py-6 text-center text-xs text-muted-foreground">
            No fields yet. Add at least one, or save an empty template if the API allows it.
          </p>
        ) : (
          <ul className="space-y-4">
            {draft.inputs.map((row, i) => (
              <li
                key={`${i}-${row.fieldName}`}
                className="rounded-lg border border-border bg-muted/10 p-4"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    Field {i + 1}
                  </span>
                  <div className="flex gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      disabled={i === 0}
                      onClick={() =>
                        setDraft((d) => {
                          const inputs = [...d.inputs];
                          const t = inputs[i - 1];
                          inputs[i - 1] = inputs[i]!;
                          inputs[i] = t!;
                          return {
                            ...d,
                            inputs: inputs.map((inp, j) => ({
                              ...inp,
                              displayOrder: j,
                            })),
                          };
                        })
                      }
                      aria-label="Move up"
                    >
                      <ChevronUp className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      disabled={i === draft.inputs.length - 1}
                      onClick={() =>
                        setDraft((d) => {
                          const inputs = [...d.inputs];
                          const t = inputs[i + 1];
                          inputs[i + 1] = inputs[i]!;
                          inputs[i] = t!;
                          return {
                            ...d,
                            inputs: inputs.map((inp, j) => ({
                              ...inp,
                              displayOrder: j,
                            })),
                          };
                        })
                      }
                      aria-label="Move down"
                    >
                      <ChevronDown className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8 text-destructive"
                      onClick={() =>
                        setDraft((d) => ({
                          ...d,
                          inputs: d.inputs
                            .filter((_, j) => j !== i)
                            .map((inp, j) => ({ ...inp, displayOrder: j })),
                        }))
                      }
                      aria-label="Remove field"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs">Input type</Label>
                    <select
                      className="border-input bg-background ring-offset-background focus-visible:ring-ring flex h-9 w-full rounded-md border px-3 py-1 text-sm shadow-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
                      value={
                        ALLOWED_INPUT_TYPES.includes(
                          row.inputType as (typeof ALLOWED_INPUT_TYPES)[number],
                        )
                          ? row.inputType
                          : "text"
                      }
                      onChange={(e) => {
                        const inputType = e.target.value;
                        setDraft((d) => ({
                          ...d,
                          inputs: d.inputs.map((inp, j) =>
                            j === i
                              ? {
                                  ...inp,
                                  inputType,
                                  options: inputNeedsOptions(inputType) ? inp.options : [],
                                  defaultValue: null,
                                }
                              : inp,
                          ),
                        }));
                      }}
                    >
                      {ALLOWED_INPUT_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                    {row.inputType === "textarea" ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        Respondents use a rich text editor (bold, lists, headings). Answers are
                        saved as HTML and shown with formatting wherever the contract is viewed.
                      </p>
                    ) : null}
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs">Label</Label>
                    <Input
                      value={row.label}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          inputs: d.inputs.map((inp, j) =>
                            j === i ? { ...inp, label: e.target.value } : inp,
                          ),
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label className="text-xs">Placeholder (optional)</Label>
                    <Input
                      value={row.placeholder ?? ""}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          inputs: d.inputs.map((inp, j) =>
                            j === i
                              ? {
                                  ...inp,
                                  placeholder: e.target.value.trim() ? e.target.value : null,
                                }
                              : inp,
                          ),
                        }))
                      }
                    />
                  </div>
                  <div className="flex items-center gap-2 sm:col-span-2">
                    <Checkbox
                      id={`req-${i}`}
                      checked={row.required}
                      onCheckedChange={(c) =>
                        setDraft((d) => ({
                          ...d,
                          inputs: d.inputs.map((inp, j) =>
                            j === i ? { ...inp, required: c === true } : inp,
                          ),
                        }))
                      }
                    />
                    <Label htmlFor={`req-${i}`} className="text-sm font-normal">
                      Required
                    </Label>
                  </div>
                  {inputNeedsOptions(row.inputType) ? (
                    <SelectOrRadioOptionsEditor
                      fieldIndex={i}
                      options={row.options}
                      setDraft={setDraft}
                    />
                  ) : null}
                  <TemplateDefaultEditor row={row} fieldIndex={i} setDraft={setDraft} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </ScrollArea>
  );
}

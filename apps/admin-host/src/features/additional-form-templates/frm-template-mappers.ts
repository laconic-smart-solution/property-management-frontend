import type {
  FrmFormDto,
  FrmFormInputUpsert,
  FrmFormUpsertBody,
  FrmInputDto,
} from "@repo/contract";

function normalizeTemplateDefault(v: string | null | undefined): string | null {
  if (v == null) return null;
  const t = v.trim();
  return t.length === 0 ? null : v;
}

export function emptyFrmTemplateDraft(): FrmFormUpsertBody {
  return {
    name: "",
    inputs: [],
  };
}

export function frmFormDtoToUpsert(dto: FrmFormDto): FrmFormUpsertBody {
  const inputs = [...dto.inputs].sort((a, b) => a.displayOrder - b.displayOrder);
  return {
    name: dto.name,
    inputs: inputs.map((inp) => ({
      ...(inp.id != null && inp.id > 0 ? { id: inp.id } : {}),
      inputType: inp.inputType,
      fieldName: inp.fieldName,
      label: inp.label,
      displayOrder: inp.displayOrder,
      required: inp.required,
      placeholder: inp.placeholder,
      defaultValue: inp.defaultValue ?? null,
      options: [...(inp.options ?? [])]
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((o) => ({
          ...(o.id != null && o.id > 0 ? { id: o.id } : {}),
          label: o.label,
          value: o.value,
          displayOrder: o.displayOrder,
        })),
    })),
  };
}

export function upsertBodyToPreviewDto(body: FrmFormUpsertBody): FrmFormDto {
  const inputs = [...body.inputs].sort((a, b) => a.displayOrder - b.displayOrder);
  return {
    id: 0,
    name: body.name.trim() || "Preview",
    inputs: inputs.map((inp, idx): FrmInputDto => ({
      inputType: inp.inputType,
      fieldName: inp.fieldName.trim() || `field_${idx + 1}`,
      label: inp.label.trim() || `Field ${idx + 1}`,
      displayOrder: idx,
      required: inp.required,
      placeholder: inp.placeholder,
      defaultValue: inp.defaultValue ?? null,
      options: [...inp.options]
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((o, oi) => ({
          label: o.label,
          value: o.value,
          displayOrder: oi,
        })),
    })),
  };
}

export function inputNeedsOptions(inputType: string): boolean {
  return inputType === "select" || inputType === "radio";
}

/** Used by live preview only: resets the preview form when labels/types/options/order change—not when textarea defaults change (those are edited in preview). */
export function frmTemplatePreviewStructuralKey(body: FrmFormUpsertBody): string {
  const sorted = [...body.inputs].sort((a, b) => a.displayOrder - b.displayOrder);
  return JSON.stringify(
    sorted.map((inp) => ({
      inputType: inp.inputType,
      fieldName: inp.fieldName.trim(),
      label: inp.label.trim(),
      displayOrder: inp.displayOrder,
      required: inp.required,
      placeholder: inp.placeholder?.trim() ?? null,
      options: inputNeedsOptions(inp.inputType)
        ? [...inp.options]
            .sort((x, y) => x.displayOrder - y.displayOrder)
            .map((o) => ({
              label: o.label.trim(),
              value: o.value.trim(),
            }))
        : [],
    })),
  );
}

export function nextAutoFieldName(inputs: FrmFormUpsertBody["inputs"]): string {
  let max = 0;
  for (const inp of inputs) {
    const m = /^field_(\d+)$/i.exec(inp.fieldName.trim());
    if (m) {
      const n = Number(m[1]);
      if (Number.isFinite(n)) max = Math.max(max, n);
    }
  }
  return `field_${max + 1}`;
}

export function defaultInputRow(index: number): FrmFormInputUpsert {
  return {
    inputType: "text",
    fieldName: `field_${index + 1}`,
    label: "",
    displayOrder: index,
    required: false,
    placeholder: null,
    defaultValue: null,
    options: [],
  };
}

export function normalizeUpsertBody(body: FrmFormUpsertBody): FrmFormUpsertBody {
  const sorted = [...body.inputs].sort((a, b) => a.displayOrder - b.displayOrder);
  return {
    name: body.name.trim(),
    inputs: sorted.map((inp, i) => {
      const needOpts = inputNeedsOptions(inp.inputType);
      const opts = needOpts
        ? [...inp.options].sort((a, b) => a.displayOrder - b.displayOrder)
        : [];
      return {
        ...inp,
        fieldName: inp.fieldName.trim(),
        label: inp.label.trim(),
        displayOrder: i,
        placeholder: inp.placeholder?.trim() ? inp.placeholder.trim() : null,
        defaultValue: normalizeTemplateDefault(inp.defaultValue),
        options: opts.map((o, j) => ({
          label: o.label.trim(),
          value: o.value.trim(),
          displayOrder: j,
        })),
      };
    }),
  };
}

export function optionsLinesToUpsert(
  lines: string,
): Array<{ label: string; value: string; displayOrder: number }> {
  return lines
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line, i) => {
      const pipe = line.indexOf("|");
      if (pipe === -1) {
        const v = line;
        return { label: v, value: v, displayOrder: i };
      }
      const label = line.slice(0, pipe).trim();
      const value = line.slice(pipe + 1).trim() || label;
      return { label, value, displayOrder: i };
    });
}

export function upsertOptionsToLines(
  options: FrmFormInputUpsert["options"],
): string {
  return options.map((o) => `${o.label} | ${o.value}`).join("\n");
}

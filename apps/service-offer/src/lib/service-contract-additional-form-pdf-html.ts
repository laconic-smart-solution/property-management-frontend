import type {
  ContractApis,
  FrmInputDto,
  ServiceContractAdditionalFormPdfPageSize,
} from "@repo/contract";

export function displayAdditionalAnswerLine(
  input: FrmInputDto,
  rawValue: string | null | undefined,
): string {
  const value = (rawValue ?? "").trim();
  if (!value) {
    return "—";
  }
  if (input.inputType === "checkbox") {
    if (value === "true") return "Yes";
    if (value === "false") return "No";
  }
  if (input.inputType === "select" || input.inputType === "radio") {
    const hit = input.options?.find((o) => String(o.value) === value);
    return hit?.label ?? value;
  }
  return value;
}

export async function previewContractAdditionalFormPdf(
  apis: ContractApis,
  contractId: number,
  pageSize?: ServiceContractAdditionalFormPdfPageSize,
): Promise<void> {
  const blob = await apis.getAdditionalFormPdfBlob(contractId, { download: false, pageSize });
  const url = URL.createObjectURL(blob);
  window.open(url, "_blank", "noopener,noreferrer");
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function downloadContractAdditionalFormPdf(
  apis: ContractApis,
  contractId: number,
  pageSize?: ServiceContractAdditionalFormPdfPageSize,
): Promise<void> {
  const blob = await apis.getAdditionalFormPdfBlob(contractId, { download: true, pageSize });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `contract-${contractId}-additional-form.pdf`;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

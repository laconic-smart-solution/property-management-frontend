import type { DocumentTypePageRow } from "./document-type-pageable";
import { fetchAllDocumentTypeCodeValuesPageable } from "./document-type-pageable";

export { PRTY_CODE_VALUE_CATEGORY_DOCUMENT_TYPE } from "./document-type-category";

export type DocumentTypeCodeValue = {
  id?: number;
  type: string;
  color?: string;
};

export type FetchDocumentTypeCodeValuesOptions = {
  prtyApiOrigin?: string;
  getAccessToken: () => string | null | undefined;
};

function toCodeValue(row: DocumentTypePageRow): DocumentTypeCodeValue {
  return {
    id: row.id,
    type: row.type,
    color: row.color,
  };
}

/**
 * Lists DOCUMENT_TYPE code values using only `POST /api/v1/code-value-types/pageable`
 * (aggregates pages; see api-docs.json — type lists should use the pageable API).
 */
export async function fetchDocumentTypeCodeValues(
  options: FetchDocumentTypeCodeValuesOptions,
): Promise<DocumentTypeCodeValue[]> {
  const rows = await fetchAllDocumentTypeCodeValuesPageable(options);
  return rows.map(toCodeValue);
}

import { useQuery } from "@tanstack/react-query";
import { documentManagerKeys } from "../query-keys";
import type { DocumentApis } from "../api/create-document-apis";

export function useDistinctDocumentEntityIds(
  apis: DocumentApis,
  params: { entityType: string; pageNumber: number; pageSize: number },
  options: { enabled?: boolean } = {},
) {
  const { enabled = true } = options;
  const trimmedType = params.entityType.trim();

  return useQuery({
    queryKey: documentManagerKeys.distinctEntityIds(
      trimmedType,
      params.pageNumber,
      params.pageSize,
    ),
    queryFn: () =>
      apis.distinctEntityIds({
        entityType: trimmedType,
        pageNumber: params.pageNumber,
        pageSize: params.pageSize,
      }),
    enabled: enabled && trimmedType.length > 0,
  });
}

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { createDocumentApis } from "../api/create-document-apis";
import { appEnv } from "@repo/config/public-env";
import { getAccessToken as getAccessTokenFromCookies } from "@repo/auth-shared";
import { documentManagerKeys } from "../query-keys";
import type { DocuPageableRequest } from "../types";

export function useDocumentsPageable(
  req: DocuPageableRequest,
  options?: {
    enabled?: boolean;
    fileApiOrigin?: string;
    docuApiOrigin?: string;
    getAccessToken?: () => string | null | undefined;
  },
) {
  const fileOrigin = options?.fileApiOrigin ?? appEnv.fileApiOrigin;
  const docuOrigin = options?.docuApiOrigin ?? appEnv.docuApiOrigin;

  const apis = useMemo(
    () =>
      createDocumentApis({
        fileApiOrigin: fileOrigin,
        docuApiOrigin: docuOrigin,
        getAccessToken:
          options?.getAccessToken ??
          (() => getAccessTokenFromCookies() ?? undefined),
      }),
    [docuOrigin, fileOrigin, options?.getAccessToken],
  );

  return useQuery({
    queryKey: documentManagerKeys.pageable(req),
    queryFn: () => apis.pageable(req),
    enabled:
      options?.enabled !== false &&
      Number.isFinite(req.filter.entityId) &&
      req.filter.entityId >= 0,
  });
}

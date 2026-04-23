import { appEnv } from "@repo/config/public-env";
import { getAccessToken as getAccessTokenFromCookies } from "@repo/auth-shared";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { createDocumentApis } from "../api/create-document-apis";
import { documentManagerKeys } from "../query-keys";
import type { EntityType } from "../types";

export function useDocumentFolders(
  entityType: EntityType,
  entityId: number,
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
    queryKey: documentManagerKeys.folderEntity(entityType, entityId),
    queryFn: () => apis.listFolders(entityType, entityId),
    enabled:
      options?.enabled !== false &&
      Number.isFinite(entityId) &&
      entityId >= 0,
  });
}

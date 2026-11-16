import { attach401RefreshInterceptor, attachOrganizationIdInterceptor } from "@repo/auth-ui";
import { readSessionFromCookies } from "@repo/auth-shared";
import axios, { AxiosError, type AxiosResponse } from "axios";
import type {
  CreateDocuFolderRequest,
  CreateDocuDocumentRequest,
  DocuDocumentDto,
  DocuFolderPageableRequest,
  DocuFolderDto,
  DocuPageableRequest,
  DocuPageResult,
  ImageUploadResult,
  MoveDocuDocumentFolderRequest,
  RoleOption,
  UpdateDocuFolderRequest,
} from "../types";

function isFailureEnvelope(data: unknown): boolean {
  if (!data || typeof data !== "object") return false;
  const s = (data as { success?: unknown }).success;
  if (s === false || s === 0) return true;
  if (typeof s === "string") {
    const v = s.trim().toLowerCase();
    return v === "false" || v === "0" || v === "fail" || v === "failed";
  }
  return false;
}

function rejectAsEnvelopeError(response: AxiosResponse): Promise<never> {
  const data = response.data as { message?: string };
  const err = new AxiosError(
    data.message ?? "Request failed",
    String(response.status),
    response.config,
    response.request,
    response,
  );
  return Promise.reject(err);
}

function unwrapEnvelope<T>(data: unknown): T {
  if (
    data &&
    typeof data === "object" &&
    "data" in data &&
    (data as { data: unknown }).data !== undefined
  ) {
    return (data as { data: T }).data;
  }
  return data as T;
}

function normalizeDocumentList(data: unknown): DocuDocumentDto[] {
  const inner = unwrapEnvelope<unknown>(data);
  if (Array.isArray(inner)) return inner as DocuDocumentDto[];
  if (
    inner &&
    typeof inner === "object" &&
    Array.isArray((inner as { content?: unknown }).content)
  ) {
    return (inner as { content: DocuDocumentDto[] }).content;
  }
  return [];
}

function normalizePageable<T>(
  data: unknown,
  fallbackSize = 12,
): DocuPageResult<T> {
  const envelope =
    data && typeof data === "object"
      ? (data as Partial<{ data: unknown; meta: unknown }>)
      : null;

  // `ApiResponse` shape keeps `data` and `meta` on the same envelope.
  // Do not unwrap first, otherwise `meta` is lost.
  if (
    envelope &&
    "data" in envelope &&
    envelope.data !== undefined &&
    "meta" in envelope
  ) {
    const rows = Array.isArray(envelope.data) ? (envelope.data as T[]) : [];
    const metaObj =
      envelope.meta && typeof envelope.meta === "object"
        ? (envelope.meta as Partial<{
            page: number;
            size: number;
            totalElements: number;
            totalPages: number;
          }>)
        : {};

    return {
      data: rows,
      meta: {
        page: typeof metaObj.page === "number" ? metaObj.page : 1,
        size: typeof metaObj.size === "number" ? metaObj.size : fallbackSize,
        totalElements:
          typeof metaObj.totalElements === "number"
            ? metaObj.totalElements
            : rows.length,
        totalPages:
          typeof metaObj.totalPages === "number" ? metaObj.totalPages : 1,
      },
    };
  }

  const inner = unwrapEnvelope<unknown>(data);
  if (!inner || typeof inner !== "object") {
    return {
      data: [],
      meta: { page: 1, size: fallbackSize, totalElements: 0, totalPages: 1 },
    };
  }

  const o = inner as {
    data?: unknown;
    meta?: unknown;
  };

  const rows = Array.isArray(o.data)
    ? (o.data as T[])
    : Array.isArray(inner)
      ? (inner as T[])
      : [];
  const metaObj =
    o.meta && typeof o.meta === "object"
      ? (o.meta as Partial<{
          page: number;
          size: number;
          totalElements: number;
          totalPages: number;
        }>)
      : {};

  return {
    data: rows,
    meta: {
      page: typeof metaObj.page === "number" ? metaObj.page : 1,
      size: typeof metaObj.size === "number" ? metaObj.size : fallbackSize,
      totalElements:
        typeof metaObj.totalElements === "number"
          ? metaObj.totalElements
          : rows.length,
      totalPages:
        typeof metaObj.totalPages === "number" ? metaObj.totalPages : 1,
    },
  };
}

export type DocumentApis = {
  uploadFile: (
    file: File,
    onProgress?: (percent: number) => void,
  ) => Promise<ImageUploadResult>;
  downloadFileBlob: (storedFileName: string) => Promise<Blob>;
  listDocuments: (
    entityType: string,
    entityId: number,
  ) => Promise<DocuDocumentDto[]>;
  createDocument: (
    body: CreateDocuDocumentRequest,
  ) => Promise<DocuDocumentDto | void>;
  deleteDocument: (id: number) => Promise<void>;
  moveDocumentFolder: (
    id: number,
    body: MoveDocuDocumentFolderRequest,
  ) => Promise<DocuDocumentDto | void>;
  pageable: (
    body: DocuPageableRequest,
  ) => Promise<DocuPageResult<DocuDocumentDto>>;
  distinctEntityIds: (params: {
    entityType: string;
    pageNumber: number;
    pageSize: number;
  }) => Promise<DocuPageResult<number>>;
  listFolders: (
    entityType: string,
    entityId: number,
  ) => Promise<DocuFolderDto[]>;
  folderPageable: (
    body: DocuFolderPageableRequest,
  ) => Promise<DocuPageResult<DocuFolderDto>>;
  createFolder: (
    body: CreateDocuFolderRequest,
  ) => Promise<DocuFolderDto | void>;
  updateFolder: (
    id: number,
    body: UpdateDocuFolderRequest,
  ) => Promise<DocuFolderDto | void>;
  deleteFolder: (id: number) => Promise<void>;
  listOrganizationRoles: () => Promise<RoleOption[]>;
  getCurrentUserRoleId: () => Promise<number | null>;
  getCurrentUserId: () => Promise<number | null>;
};

export function createDocumentApis(options: {
  fileApiOrigin: string;
  docuApiOrigin: string;
  getAccessToken: () => string | null | undefined;
}): DocumentApis {
  let tokenOverride: string | null = null;
  const bearer = () => tokenOverride ?? options.getAccessToken() ?? undefined;

  const fileClient = axios.create();
  const docuClient = axios.create();

  for (const c of [fileClient, docuClient]) {
    c.interceptors.request.use((config) => {
      const t = bearer();
      if (t) {
        config.headers = config.headers ?? {};
        (config.headers as Record<string, string>).Authorization =
          `Bearer ${t}`;
      }
      return config;
    });
    attachOrganizationIdInterceptor(c);

    c.interceptors.response.use(
      (response) => {
        if (isFailureEnvelope(response.data)) {
          return rejectAsEnvelopeError(response);
        }
        return response;
      },
      (error: unknown) => Promise.reject(error),
    );
  }

  const onTok = (t: string) => {
    tokenOverride = t;
  };
  attach401RefreshInterceptor(fileClient, { onAccessTokenUpdated: onTok });
  attach401RefreshInterceptor(docuClient, { onAccessTokenUpdated: onTok });

  const fileOrigin = options.fileApiOrigin.replace(/\/$/, "");
  const docuOrigin = options.docuApiOrigin.replace(/\/$/, "");
  const fileBase = `https://api-ai-pms.laconic.co.th/api/v1/image`;

  const docuBase = `${docuOrigin}/api/v1/docu/documents`;
  const folderBase = `${docuOrigin}/api/v1/docu/folders`;

  return {
    async uploadFile(file, onProgress) {
      const form = new FormData();
      form.append("file", file);
      const res = await fileClient.post<unknown>(`${fileBase}/file`, form, {
        headers: { "Content-Type": "multipart/form-data" },
        onUploadProgress: onProgress
          ? (e) => {
              const t = e.total ?? 0;
              if (t > 0) onProgress(Math.round((e.loaded / t) * 100));
            }
          : undefined,
      });
      return unwrapEnvelope<ImageUploadResult>(res.data);
    },

    async downloadFileBlob(storedFileName) {
      const res = await fileClient.get(`https://pdn-api-files.laconic.co.th/api/file/v1/file`, {
        params: { relativePath: storedFileName },
        responseType: "blob",
        timeout: 5000,
      });
      return res.data as Blob;
    },

    async listDocuments(entityType, entityId) {
      const res = await docuClient.get(docuBase, {
        params: { entityType, entityId },
      });
      return normalizeDocumentList(res.data);
    },

    async createDocument(body) {
      const res = await docuClient.post<unknown>(docuBase, body);
      const raw = res.data;
      if (raw == null) return;
      if (typeof raw === "object" && Object.keys(raw as object).length === 0) {
        return;
      }
      const inner = unwrapEnvelope<DocuDocumentDto | undefined>(raw);
      if (inner && typeof inner === "object" && "id" in inner) {
        return inner as DocuDocumentDto;
      }
      return;
    },

    async deleteDocument(id) {
      await docuClient.delete(`${docuBase}/${id}`);
    },

    async moveDocumentFolder(id, body) {
      const res = await docuClient.patch<unknown>(
        `${docuBase}/${id}/move-folder`,
        body,
      );
      const raw = res.data;
      if (raw == null) return;
      const inner = unwrapEnvelope<DocuDocumentDto | undefined>(raw);
      if (inner && typeof inner === "object" && "id" in inner) {
        return inner as DocuDocumentDto;
      }
      return;
    },

    async pageable(body) {
      const res = await docuClient.post<unknown>(`${docuBase}/pageable`, body);
      return normalizePageable<DocuDocumentDto>(res.data, body.pageSize);
    },

    async distinctEntityIds(params: {
      entityType: string;
      pageNumber: number;
      pageSize: number;
    }) {
      const res = await docuClient.get<unknown>(`${docuBase}/distinct-entity-ids`, {
        params: {
          entityType: params.entityType,
          pageNumber: params.pageNumber,
          pageSize: params.pageSize,
        },
      });
      return normalizePageable<number>(res.data, params.pageSize);
    },

    async listFolders(entityType, entityId) {
      const res = await docuClient.get(folderBase, {
        params: { entityType, entityId },
      });
      const inner = unwrapEnvelope<unknown>(res.data);
      return Array.isArray(inner) ? (inner as DocuFolderDto[]) : [];
    },

    async folderPageable(body) {
      const res = await docuClient.post<unknown>(`${folderBase}/pageable`, body);
      return normalizePageable<DocuFolderDto>(res.data, body.pageSize);
    },

    async createFolder(body) {
      const res = await docuClient.post<unknown>(folderBase, body);
      const raw = res.data;
      if (raw == null) return;
      if (typeof raw === "object" && Object.keys(raw as object).length === 0) {
        return;
      }
      const inner = unwrapEnvelope<DocuFolderDto | undefined>(raw);
      if (inner && typeof inner === "object" && "id" in inner) {
        return inner as DocuFolderDto;
      }
      return;
    },

    async updateFolder(id, body) {
      const res = await docuClient.put<unknown>(`${folderBase}/${id}`, body);
      const raw = res.data;
      if (raw == null) return;
      if (typeof raw === "object" && Object.keys(raw as object).length === 0) {
        return;
      }
      const inner = unwrapEnvelope<DocuFolderDto | undefined>(raw);
      if (inner && typeof inner === "object" && "id" in inner) {
        return inner as DocuFolderDto;
      }
      return;
    },

    async deleteFolder(id) {
      await docuClient.delete(`${folderBase}/${id}`);
    },

    async listOrganizationRoles() {
      const res = await docuClient.post<unknown>(`${docuOrigin}/api/v1/roles/pageable`, {
        pageNumber: 1,
        pageSize: 200,
        sortBy: "name",
        sortOrder: "ASC",
      });
      const paged = normalizePageable<{ id: number; name: string }>(res.data, 200);
      return paged.data
        .filter((row) => typeof row.id === "number" && typeof row.name === "string")
        .map((row) => ({ id: row.id, name: row.name }));
    },

    async getCurrentUserRoleId() {
      const session = readSessionFromCookies();
      const authServerUserId = session?.user?.id;
      if (!authServerUserId) {
        return null;
      }
      const res = await docuClient.get<unknown>(`${docuOrigin}/api/v1/users/auth/${encodeURIComponent(authServerUserId)}`);
      const user = unwrapEnvelope<{ roleId?: number | null } | null>(res.data);
      return typeof user?.roleId === "number" ? user.roleId : null;
    },

    async getCurrentUserId() {
      const session = readSessionFromCookies();
      const authServerUserId = session?.user?.id;
      if (!authServerUserId) {
        return null;
      }
      const res = await docuClient.get<unknown>(
        `${docuOrigin}/api/v1/users/auth/${encodeURIComponent(authServerUserId)}`,
      );
      const user = unwrapEnvelope<{ id?: number | null } | null>(res.data);
      return typeof user?.id === "number" ? user.id : null;
    },
  };
}

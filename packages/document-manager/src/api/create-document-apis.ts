import { attach401RefreshInterceptor } from "@repo/auth-ui";
import axios, { AxiosError, type AxiosResponse } from "axios";
import type {
  CreateDocuFolderRequest,
  CreateDocuDocumentRequest,
  DocuDocumentDto,
  DocuFolderDto,
  DocuPageableRequest,
  DocuPageResult,
  ImageUploadResult,
  UpdateDocuFolderRequest,
} from "../types";

function isFailureEnvelope(data: unknown): boolean {
  if (!data || typeof data !== "object") return false;
  const s = (data as { success?: unknown }).success;
  return s === false || s === 0;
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

function normalizePageable(data: unknown): DocuPageResult<DocuDocumentDto> {
  const inner = unwrapEnvelope<unknown>(data);
  if (
    !inner ||
    typeof inner !== "object" ||
    !("data" in inner) ||
    !("meta" in inner)
  ) {
    return {
      data: [],
      meta: { page: 1, size: 12, totalElements: 0, totalPages: 1 },
    };
  }

  const o = inner as {
    data?: unknown;
    meta?: unknown;
  };

  const rows = Array.isArray(o.data) ? (o.data as DocuDocumentDto[]) : [];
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
      size: typeof metaObj.size === "number" ? metaObj.size : 12,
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
  pageable: (
    body: DocuPageableRequest,
  ) => Promise<DocuPageResult<DocuDocumentDto>>;
  listFolders: (
    entityType: string,
    entityId: number,
  ) => Promise<DocuFolderDto[]>;
  createFolder: (
    body: CreateDocuFolderRequest,
  ) => Promise<DocuFolderDto | void>;
  updateFolder: (
    id: number,
    body: UpdateDocuFolderRequest,
  ) => Promise<DocuFolderDto | void>;
  deleteFolder: (id: number) => Promise<void>;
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
  const fileBase = `${fileOrigin}/api/v1/image`;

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
      const res = await fileClient.get(`${fileBase}/file`, {
        params: { image: storedFileName },
        responseType: "blob",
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

    async pageable(body) {
      const res = await docuClient.post<unknown>(`${docuBase}/pageable`, body);
      return normalizePageable(res.data);
    },

    async listFolders(entityType, entityId) {
      const res = await docuClient.get(folderBase, {
        params: { entityType, entityId },
      });
      const inner = unwrapEnvelope<unknown>(res.data);
      return Array.isArray(inner) ? (inner as DocuFolderDto[]) : [];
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
  };
}

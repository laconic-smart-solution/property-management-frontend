import {
  attach401RefreshInterceptor,
  attachOrganizationIdInterceptor,
} from "@repo/auth-ui";
import { readSessionFromCookies } from "@repo/auth-shared";
import axios, { AxiosError, type AxiosResponse } from "axios";
import type {
  CreateNoteRequest,
  NoteDto,
  NotePageResult,
  NotePageableRequest,
  UpdateNoteRequest,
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

function normalizePageable<T>(
  data: unknown,
  fallbackSize = 12,
): NotePageResult<T> {
  const envelope =
    data && typeof data === "object"
      ? (data as Partial<{ data: unknown; meta: unknown }>)
      : null;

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
  const rows = Array.isArray(inner) ? (inner as T[]) : [];
  return {
    data: rows,
    meta: {
      page: 1,
      size: fallbackSize,
      totalElements: rows.length,
      totalPages: 1,
    },
  };
}

/** Make a `fileUrl` from `POST /image/file` usable as an `<img src>`. */
function normalizeImageFileUrl(fileUrl: string, fileApiOrigin: string): string {
  const t = fileUrl.trim();
  if (!t) return t;
  if (/^https?:\/\//i.test(t)) return t;
  const origin = fileApiOrigin.replace(/\/$/, "");
  const withPort = t.match(/^(\d{2,5})(\/.+)/);
  if (withPort) {
    try {
      const u = new URL(origin.includes("://") ? origin : `http://${origin}`);
      return `${u.protocol}//${u.hostname}:${withPort[1]}${withPort[2]}`;
    } catch {
      return t;
    }
  }
  if (t.startsWith("/")) return `${origin}${t}`;
  return t;
}

export type NoteApis = {
  pageable: (body: NotePageableRequest) => Promise<NotePageResult<NoteDto>>;
  listByEntity: (entityType: string, entityId: number) => Promise<NoteDto[]>;
  getById: (id: number) => Promise<NoteDto>;
  createNote: (body: CreateNoteRequest) => Promise<NoteDto | void>;
  updateNote: (id: number, body: UpdateNoteRequest) => Promise<NoteDto | void>;
  deleteNote: (id: number) => Promise<void>;
  setPinned: (id: number, pinned: boolean) => Promise<NoteDto | void>;
  uploadImage: (file: File) => Promise<string>;
  getCurrentUserId: () => Promise<number | null>;
};

export function createNoteApis(options: {
  docuApiOrigin: string;
  fileApiOrigin: string;
  getAccessToken: () => string | null | undefined;
}): NoteApis {
  let tokenOverride: string | null = null;
  const bearer = () => tokenOverride ?? options.getAccessToken() ?? undefined;

  const client = axios.create();
  client.interceptors.request.use((config) => {
    const t = bearer();
    if (t) {
      config.headers = config.headers ?? {};
      (config.headers as Record<string, string>).Authorization = `Bearer ${t}`;
    }
    return config;
  });
  attachOrganizationIdInterceptor(client);
  client.interceptors.response.use(
    (response) => {
      if (isFailureEnvelope(response.data)) {
        return rejectAsEnvelopeError(response);
      }
      return response;
    },
    (error: unknown) => Promise.reject(error),
  );
  attach401RefreshInterceptor(client, {
    onAccessTokenUpdated: (t: string) => {
      tokenOverride = t;
    },
  });

  const docuOrigin = options.docuApiOrigin.replace(/\/$/, "");
  const noteBase = `${docuOrigin}/api/v1/notes`;
  const imageBase = `${docuOrigin}/api/v1/image`;

  function unwrapEntity(raw: unknown): NoteDto | void {
    if (raw == null) return;
    if (typeof raw === "object" && Object.keys(raw as object).length === 0) {
      return;
    }
    const inner = unwrapEnvelope<NoteDto | undefined>(raw);
    if (inner && typeof inner === "object" && "id" in inner) {
      return inner as NoteDto;
    }
    return;
  }

  return {
    async pageable(body) {
      const res = await client.post<unknown>(`${noteBase}/pageable`, body);
      return normalizePageable<NoteDto>(res.data, body.pageSize);
    },

    async listByEntity(entityType, entityId) {
      const res = await client.get(noteBase, {
        params: { entityType, entityId },
      });
      const inner = unwrapEnvelope<unknown>(res.data);
      return Array.isArray(inner) ? (inner as NoteDto[]) : [];
    },

    async getById(id) {
      const res = await client.get<unknown>(`${noteBase}/${id}`);
      return unwrapEnvelope<NoteDto>(res.data);
    },

    async createNote(body) {
      const res = await client.post<unknown>(noteBase, body);
      return unwrapEntity(res.data);
    },

    async updateNote(id, body) {
      const res = await client.put<unknown>(`${noteBase}/${id}`, body);
      return unwrapEntity(res.data);
    },

    async deleteNote(id) {
      await client.delete(`${noteBase}/${id}`);
    },

    async setPinned(id, pinned) {
      const res = await client.patch<unknown>(`${noteBase}/${id}/pin`, {
        pinned,
      });
      return unwrapEntity(res.data);
    },

    async uploadImage(file) {
      const form = new FormData();
      form.append("file", file);
      const res = await client.post<unknown>(`${imageBase}/file`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const data = unwrapEnvelope<{ fileUrl?: string } | undefined>(res.data);
      const fileUrl = data?.fileUrl?.trim();
      if (!fileUrl) {
        throw new Error("Image upload did not return a file URL");
      }
      return normalizeImageFileUrl(fileUrl, options.fileApiOrigin);
    },

    async getCurrentUserId() {
      const session = readSessionFromCookies();
      const authServerUserId = session?.user?.id;
      if (!authServerUserId) {
        return null;
      }
      const res = await client.get<unknown>(
        `${docuOrigin}/api/v1/users/auth/${encodeURIComponent(authServerUserId)}`,
      );
      const user = unwrapEnvelope<{ id?: number | null } | null>(res.data);
      return typeof user?.id === "number" ? user.id : null;
    },
  };
}

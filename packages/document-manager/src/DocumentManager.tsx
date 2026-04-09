import { appEnv } from "@repo/config/public-env";
import { getAccessToken as getAccessTokenFromCookies } from "@repo/auth-shared";
import { usePagination } from "@repo/hooks";
import {
  Button,
  ConfirmAlertModal,
  ErrorState,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  showToast,
} from "@repo/ui";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import axios from "axios";
import { FileText, Search, Upload } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { createDocumentApis } from "./api/create-document-apis";
import { DOCUMENT_TYPE_COLORS, DOCUMENT_TYPE_LABELS } from "./constants";
import { DocumentCard } from "./components/DocumentCard";
import { DocumentPaginationBar } from "./components/DocumentPaginationBar";
import { UploadDocumentsModal } from "./components/UploadDocumentsModal";
import { extractStoredFileName } from "./lib/extract-stored-file-name";
import { documentManagerKeys } from "./query-keys";
import type {
  DocuDocumentDto,
  DocuDocumentsPageableFilter,
  DocuPageableRequest,
  DocumentType,
  EntityType,
} from "./types";
import { ALL_DOCUMENT_TYPES } from "./types";

export type DocumentManagerProps = {
  entityType: EntityType;
  entityId: number;
  allowedDocumentTypes?: DocumentType[];
  title?: string;
  readOnly?: boolean;
  /** Shown on cards and sent as `uploadedBy` when creating documents. */
  uploadedBy?: string;
  /** Override file service origin (default: `appEnv.fileApiOrigin`). */
  fileApiOrigin?: string;
  /** Override document service origin (default: `appEnv.docuApiOrigin`). */
  docuApiOrigin?: string;
  getAccessToken?: () => string | null | undefined;
  /** Initial page size for the pageable list. */
  defaultPageSize?: number;
  pageSizeOptions?: number[];
  /** URL search param for page (default `page`). Use a distinct name if multiple managers share a route. */
  paginationPageParam?: string;
  /** URL search param for page size (default `pageSize`). */
  paginationPageSizeParam?: string;
  /** Pageable `sortBy` (default `uploadedAt`). */
  pageableSortBy?: string;
  /** Pageable `sortOrder` (default `DESC`). */
  pageableSortOrder?: "ASC" | "DESC";
};

function isDocumentType(v: string): v is DocumentType {
  return (ALL_DOCUMENT_TYPES as string[]).includes(v);
}

export function DocumentManager({
  entityType,
  entityId,
  allowedDocumentTypes,
  title = "Documents",
  readOnly = false,
  uploadedBy = "",
  fileApiOrigin: fileOriginProp,
  docuApiOrigin: docuOriginProp,
  getAccessToken: getAccessTokenProp,
  defaultPageSize = 12,
  pageSizeOptions = [8, 12, 24, 48],
  paginationPageParam,
  paginationPageSizeParam,
  pageableSortBy = "uploadedAt",
  pageableSortOrder = "DESC",
}: DocumentManagerProps) {
  const queryClient = useQueryClient();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [filterType, setFilterType] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<DocuDocumentDto | null>(
    null,
  );

  const maxPageSizeFromOptions = Math.max(
    1,
    ...pageSizeOptions,
    defaultPageSize,
  );

  const { page, pageSize, setPage, setPageSize } = usePagination({
    pageParam: paginationPageParam,
    pageSizeParam: paginationPageSizeParam,
    defaultPage: 1,
    defaultPageSize,
    maxPageSize: Math.min(500, maxPageSizeFromOptions),
  });

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 300);
    return () => window.clearTimeout(t);
  }, [searchQuery]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, filterType, entityId, entityType, setPage]);

  const fileOrigin = fileOriginProp ?? appEnv.fileApiOrigin;
  const docuOrigin = docuOriginProp ?? appEnv.docuApiOrigin;

  const apis = useMemo(
    () =>
      createDocumentApis({
        fileApiOrigin: fileOrigin,
        docuApiOrigin: docuOrigin,
        getAccessToken:
          getAccessTokenProp ??
          (() => getAccessTokenFromCookies() ?? undefined),
      }),
    [docuOrigin, fileOrigin, getAccessTokenProp],
  );

  const pageableRequest = useMemo((): DocuPageableRequest => {
    const filter: DocuDocumentsPageableFilter = {
      entityType,
      entityId,
    };
    if (filterType !== "ALL" && isDocumentType(filterType)) {
      filter.documentType = filterType;
    }
    if (debouncedSearch) {
      filter.fileName = debouncedSearch;
    }
    return {
      pageNumber: page,
      pageSize,
      sortBy: pageableSortBy,
      sortOrder: pageableSortOrder,
      filter,
    };
  }, [
    debouncedSearch,
    entityId,
    entityType,
    filterType,
    page,
    pageSize,
    pageableSortBy,
    pageableSortOrder,
  ]);

  const listQuery = useQuery({
    queryKey: documentManagerKeys.pageable(pageableRequest),
    queryFn: () => apis.pageable(pageableRequest),
    enabled: Number.isFinite(entityId) && entityId > 0,
    placeholderData: keepPreviousData,
  });

  console.log("listQuery", listQuery.data);

  const pageData = listQuery.data;
  const documents = pageData?.data ?? [];
  const totalCount = pageData?.meta?.totalElements ?? 0;
  const totalPages = pageData?.meta?.totalPages ?? 1;

  console.log("pageData", pageData);
  console.log("documents", documents);
  console.log("totalCount", totalCount);
  console.log("totalPages", totalPages);
  console.log("page", page);
  console.log("pageSize", pageSize);
  console.log("listQuery", listQuery);
  console.log("pageableRequest", pageableRequest);
  console.log("apis", apis);

  useEffect(() => {
    if (!listQuery.isSuccess) return;
    if (documents.length === 0 && page > 1 && totalCount >= 0) {
      const maxP = Math.max(1, totalPages);
      if (page > maxP) setPage(maxP);
    }
  }, [documents.length, listQuery.isSuccess, page, totalCount, totalPages]);

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apis.deleteDocument(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: documentManagerKeys.entity(entityType, entityId),
      });
      showToast.success({ title: "Document removed" });
    },
    onError: (err: unknown) => {
      const msg = axios.isAxiosError(err)
        ? String(err.message)
        : "Could not delete the document.";
      showToast.error({ title: "Delete failed", description: msg });
    },
  });

  const typeOptions = allowedDocumentTypes ?? ALL_DOCUMENT_TYPES;

  async function handleDownload(doc: DocuDocumentDto) {
    try {
      const stored = extractStoredFileName(doc.filePath);
      if (!stored) {
        showToast.error({
          title: "Download failed",
          description: "Missing file reference on this document.",
        });
        return;
      }
      const blob = await apis.downloadFileBlob(stored);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = doc.fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      showToast.error({
        title: "Download failed",
        description: "Could not download the file. Please try again.",
      });
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-medium text-stone-900">{title}</h3>
          <span className="rounded-full bg-stone-100 px-2 py-0.5 text-xs text-stone-500">
            {totalCount}
          </span>
        </div>
        {!readOnly ? (
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="flex items-center gap-1.5 rounded-lg bg-[#E7AE59] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#D49A42]"
          >
            <Upload className="size-3.5" />
            Upload files
          </button>
        ) : null}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-full sm:w-[160px]">
            <SelectValue placeholder="All types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All types</SelectItem>
            {typeOptions.map((t) => (
              <SelectItem key={t} value={t}>
                <div className="flex items-center gap-2">
                  <span
                    className="inline-block size-2 rounded-sm"
                    style={{
                      backgroundColor: DOCUMENT_TYPE_COLORS[t].text,
                    }}
                  />
                  {DOCUMENT_TYPE_LABELS[t]}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-stone-400" />
          <Input
            placeholder="Search by file name…"
            className="pl-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {listQuery.isLoading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="overflow-hidden rounded-xl border border-stone-200 bg-white"
            >
              <div className="h-[120px] animate-pulse bg-stone-100" />
              <div className="space-y-2 p-3">
                <div className="h-4 w-[75%] animate-pulse rounded bg-stone-100" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-stone-100" />
                <div className="h-3 w-1/3 animate-pulse rounded bg-stone-50" />
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {listQuery.isError && !listQuery.isLoading ? (
        <ErrorState
          title="Could not load documents"
          description={
            axios.isAxiosError(listQuery.error)
              ? String(listQuery.error.message)
              : "Something went wrong."
          }
          onRetry={() => void listQuery.refetch()}
        />
      ) : null}

      {listQuery.isSuccess && totalCount === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-stone-300 py-12 text-center">
          <div className="flex size-12 items-center justify-center rounded-xl bg-stone-100">
            <FileText className="size-5 text-stone-400" />
          </div>
          <div>
            <p className="text-sm font-medium text-stone-700">
              No documents yet
            </p>
            <p className="mt-1 text-xs text-stone-400">
              {filterType === "ALL" && !debouncedSearch
                ? "Upload files to keep everything organized."
                : "No files match your filters."}
            </p>
          </div>
          {!readOnly && filterType === "ALL" && !debouncedSearch ? (
            <button
              type="button"
              onClick={() => setUploadOpen(true)}
              className="mt-2 flex items-center gap-1.5 rounded-lg bg-[#E7AE59] px-4 py-2 text-xs font-medium text-white hover:bg-[#D49A42]"
            >
              <Upload className="size-3.5" />
              Upload files
            </button>
          ) : null}
          {filterType !== "ALL" || debouncedSearch ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setFilterType("ALL");
                setSearchQuery("");
              }}
            >
              Clear filters
            </Button>
          ) : null}
        </div>
      ) : null}

      {listQuery.isSuccess && totalCount > 0 ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {documents.map((doc) => (
              <DocumentCard
                key={doc.id}
                document={doc}
                readOnly={readOnly}
                onDownload={handleDownload}
                onRequestDelete={setDeleteTarget}
              />
            ))}
          </div>
          {documents.length === 0 ? (
            <p className="text-center text-xs text-stone-500">
              Nothing on this page — try another page or clear filters.
            </p>
          ) : null}
          <DocumentPaginationBar
            pageNumber={page}
            pageSize={pageSize}
            totalPages={totalPages}
            totalCount={totalCount}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            pageSizeOptions={pageSizeOptions}
            isLoading={listQuery.isFetching}
          />
        </>
      ) : null}

      <UploadDocumentsModal
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        entityType={entityType}
        entityId={entityId}
        allowedDocumentTypes={allowedDocumentTypes}
        uploadedBy={uploadedBy}
        apis={apis}
        onUploadsFinished={() => {
          void queryClient.invalidateQueries({
            queryKey: documentManagerKeys.entity(entityType, entityId),
          });
        }}
      />

      <ConfirmAlertModal
        open={deleteTarget != null}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete document?"
        description={
          deleteTarget
            ? `This will permanently remove “${deleteTarget.fileName}” from the system. This action cannot be undone.`
            : undefined
        }
        confirmLabel="Delete"
        destructive
        pending={deleteMutation.isPending}
        onConfirm={async () => {
          const id = deleteTarget?.id;
          if (id == null) return;
          await deleteMutation.mutateAsync(id);
        }}
      />
    </div>
  );
}

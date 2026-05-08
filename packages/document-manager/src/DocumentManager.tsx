import { appEnv } from "@repo/config/public-env";
import { getAccessToken as getAccessTokenFromCookies } from "@repo/auth-shared";
import { usePagination } from "@repo/hooks";
import {
  Button,
  ConfirmAlertModal,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
  ErrorState,
  Input,
  Label,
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
import {
  ChevronRight,
  FileText,
  FolderOpen,
  FolderPlus,
  Home,
  X,
  Pencil,
  Search,
  Upload,
} from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { createDocumentApis } from "./api/create-document-apis";
import { fetchDocumentTypeCodeValues } from "./api/document-type-code-values";
import { DOCUMENT_TYPE_COLORS } from "./constants";
import { DocumentCard } from "./components/DocumentCard";
import { DocumentPaginationBar } from "./components/DocumentPaginationBar";
import { UploadDocumentsModal } from "./components/UploadDocumentsModal";
import { extractStoredFileName } from "./lib/extract-stored-file-name";
import { documentManagerKeys } from "./query-keys";
import type {
  DocuFolderAccessType,
  DocuDocumentDto,
  DocuFolderPageableRequest,
  DocuFolderDto,
  DocuDocumentsPageableFilter,
  DocuPageableRequest,
  DocumentTypeOption,
  EntityType,
} from "./types";

/** Swatch color for filters/upload; matches unit-type rows (API `color` or neutral). */
function badgeColorFromCodeValue(apiColor?: string): string {
  const raw = apiColor?.trim();
  if (raw) {
    return raw.startsWith("#") ? raw : `#${raw.replace(/^#/, "")}`;
  }
  return DOCUMENT_TYPE_COLORS.OTHER.text;
}

export type DocumentManagerProps = {
  entityType: EntityType;
  entityId: number;
  /** When set, only these code-value `type` strings appear in filters and upload (subset of API). */
  allowedDocumentTypes?: string[];
  title?: string;
  readOnly?: boolean;
  /** Shown on cards and sent as `uploadedBy` when creating documents. */
  uploadedBy?: string;
  /** Override file service origin (default: `appEnv.fileApiOrigin`). */
  fileApiOrigin?: string;
  /** Override document service origin (default: `appEnv.docuApiOrigin`). */
  docuApiOrigin?: string;
  /** Property API origin for code-value types (`POST /api/v1/code-value-types/pageable`). Default: `appEnv.prtyApiOrigin`. */
  prtyApiOrigin?: string;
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
  /**
   * Renders the “Manage document types” dialog; same contract as the unit type combobox
   * manage action. When omitted, the combobox omits the manage footer.
   */
  documentTypeManageDialog?: (ctx: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
  }) => ReactNode;
};

export function DocumentManager({
  entityType,
  entityId,
  allowedDocumentTypes,
  title = "Documents",
  readOnly = false,
  uploadedBy = "",
  fileApiOrigin: fileOriginProp,
  docuApiOrigin: docuOriginProp,
  prtyApiOrigin: prtyApiOriginProp,
  getAccessToken: getAccessTokenProp,
  defaultPageSize = 12,
  pageSizeOptions = [8, 12, 24, 48],
  paginationPageParam,
  paginationPageSizeParam,
  pageableSortBy = "uploadedAt",
  pageableSortOrder = "DESC",
  documentTypeManageDialog,
}: DocumentManagerProps) {
  const queryClient = useQueryClient();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [filterType, setFilterType] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [currentFolderId, setCurrentFolderId] = useState<number | null>(null);
  const [folderTrail, setFolderTrail] = useState<DocuFolderDto[]>([]);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderAccessType, setNewFolderAccessType] =
    useState<DocuFolderAccessType>("PUBLIC");
  const [newFolderRoleIds, setNewFolderRoleIds] = useState<number[]>([]);
  const [createFolderDialogOpen, setCreateFolderDialogOpen] = useState(false);
  const [editFolderDialogOpen, setEditFolderDialogOpen] = useState(false);
  const [editFolderName, setEditFolderName] = useState("");
  const [editFolderAccessType, setEditFolderAccessType] =
    useState<DocuFolderAccessType>("PUBLIC");
  const [editFolderRoleIds, setEditFolderRoleIds] = useState<number[]>([]);
  const [folderDeleteTarget, setFolderDeleteTarget] = useState<DocuFolderDto | null>(
    null,
  );
  const [moveTarget, setMoveTarget] = useState<DocuDocumentDto | null>(null);
  const [moveFolderValue, setMoveFolderValue] = useState<string>("ROOT");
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
  }, [currentFolderId, debouncedSearch, filterType, entityId, entityType, setPage]);

  useEffect(() => {
    setCurrentFolderId(null);
    setFolderTrail([]);
    setNewFolderName("");
    setNewFolderAccessType("PUBLIC");
    setNewFolderRoleIds([]);
    setCreateFolderDialogOpen(false);
  }, [entityId, entityType]);

  const fileOrigin = fileOriginProp ?? appEnv.fileApiOrigin;
  const docuOrigin = docuOriginProp ?? appEnv.docuApiOrigin;
  const prtyOrigin = prtyApiOriginProp ?? appEnv.prtyApiOrigin;

  const tokenGetter = useMemo(
    () =>
      getAccessTokenProp ??
      (() => getAccessTokenFromCookies() ?? undefined),
    [getAccessTokenProp],
  );

  const apis = useMemo(
    () =>
      createDocumentApis({
        fileApiOrigin: fileOrigin,
        docuApiOrigin: docuOrigin,
        getAccessToken: tokenGetter,
      }),
    [docuOrigin, fileOrigin, tokenGetter],
  );

  const documentTypeCodesQuery = useQuery({
    queryKey: documentManagerKeys.documentTypeCodes(prtyOrigin),
    queryFn: () =>
      fetchDocumentTypeCodeValues({
        prtyApiOrigin: prtyOrigin,
        getAccessToken: tokenGetter,
      }),
    staleTime: 60_000,
  });

  const resolvedDocumentTypeOptions = useMemo((): DocumentTypeOption[] => {
    if (!documentTypeCodesQuery.isSuccess || !documentTypeCodesQuery.data) {
      return [];
    }

    let opts: DocumentTypeOption[] = documentTypeCodesQuery.data
      .filter((r) => r.id != null)
      .map((r) => ({
        value: r.type,
        label: r.type?.trim() ? r.type : `Type #${r.id}`,
        color: badgeColorFromCodeValue(r.color),
      }));

    if (allowedDocumentTypes?.length) {
      const allow = new Set(allowedDocumentTypes);
      opts = opts.filter((o) => allow.has(o.value));
    }
    return opts;
  }, [
    allowedDocumentTypes,
    documentTypeCodesQuery.data,
    documentTypeCodesQuery.isSuccess,
  ]);

  useEffect(() => {
    if (filterType === "ALL") return;
    const allowed = new Set(resolvedDocumentTypeOptions.map((o) => o.value));
    if (!allowed.has(filterType)) setFilterType("ALL");
  }, [filterType, resolvedDocumentTypeOptions]);

  const pageableRequest = useMemo((): DocuPageableRequest => {
    const filter: DocuDocumentsPageableFilter = {
      entityType,
      entityId,
    };
    if (currentFolderId != null) {
      filter.folderId = currentFolderId;
    }
    if (filterType !== "ALL") {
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
    currentFolderId,
    page,
    pageSize,
    pageableSortBy,
    pageableSortOrder,
  ]);

  const listQuery = useQuery({
    queryKey: documentManagerKeys.pageable(pageableRequest),
    queryFn: () => apis.pageable(pageableRequest),
    enabled: Number.isFinite(entityId) && entityId >= 0,
    placeholderData: keepPreviousData,
  });

  const pageData = listQuery.data;
  const documents = pageData?.data ?? [];
  const totalCount = pageData?.meta?.totalElements ?? 0;
  const totalPages = pageData?.meta?.totalPages ?? 1;

  const folderPageableRequest = useMemo((): DocuFolderPageableRequest => {
    return {
      pageNumber: 1,
      pageSize: 200,
      sortBy: "folderName",
      sortOrder: "ASC",
      filter: {
        entityType,
        entityId,
        parentFolderId: currentFolderId,
      },
    };
  }, [currentFolderId, entityId, entityType]);

  const foldersQuery = useQuery({
    queryKey: documentManagerKeys.folderPageable(folderPageableRequest),
    queryFn: () => apis.folderPageable(folderPageableRequest),
    enabled: Number.isFinite(entityId) && entityId >= 0,
  });

  const visibleFolders = foldersQuery.data?.data ?? [];
  const allFoldersQuery = useQuery({
    queryKey: documentManagerKeys.folderEntity(entityType, entityId),
    queryFn: () => apis.listFolders(entityType, entityId),
    enabled: Number.isFinite(entityId) && entityId >= 0,
  });
  const allFolders = allFoldersQuery.data ?? [];
  const currentFolder =
    currentFolderId == null
      ? null
      : allFolders.find((folder) => folder.id === currentFolderId) ?? null;
  const roleOptionsQuery = useQuery({
    queryKey: ["document-manager", "roles"],
    queryFn: () => apis.listOrganizationRoles(),
    enabled: !readOnly,
    staleTime: 60_000,
  });
  const currentUserRoleQuery = useQuery({
    queryKey: ["document-manager", "current-user-role-id"],
    queryFn: () => apis.getCurrentUserRoleId(),
    enabled: !readOnly,
    staleTime: 60_000,
  });
  const allRoleOptions = roleOptionsQuery.data ?? [];
  const roleOptions = allRoleOptions.filter(
    (role) => role.id !== (currentUserRoleQuery.data ?? null),
  );
  const currentUserIdQuery = useQuery({
    queryKey: ["document-manager", "current-user-id"],
    queryFn: () => apis.getCurrentUserId(),
    enabled: !readOnly,
    staleTime: 60_000,
  });
  const currentUserId = currentUserIdQuery.data ?? null;
  const canEditCurrentFolder =
    !readOnly &&
    currentFolder != null &&
    currentUserId != null &&
    currentFolder.createdBy === currentUserId;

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

  const createFolderMutation = useMutation({
    mutationFn: (payload: {
      folderName: string;
      accessType: DocuFolderAccessType;
      roleIds: number[];
    }) =>
      apis.createFolder({
        entityType,
        entityId,
        parentFolderId: currentFolderId,
        folderName: payload.folderName,
        accessType: payload.accessType,
        roleIds: payload.accessType === "SHARED" ? payload.roleIds : [],
        createdBy: uploadedBy,
      }),
    onSuccess: async () => {
      setNewFolderName("");
      setNewFolderAccessType("PUBLIC");
      setNewFolderRoleIds([]);
      await queryClient.invalidateQueries({
        queryKey: documentManagerKeys.folders,
      });
      showToast.success({ title: "Folder created" });
    },
    onError: (err: unknown) => {
      const msg = axios.isAxiosError(err)
        ? String(err.message)
        : "Could not create folder.";
      showToast.error({ title: "Create folder failed", description: msg });
    },
  });

  const updateFolderMutation = useMutation({
    mutationFn: (payload: {
      folderId: number;
      parentFolderId: number | null | undefined;
      folderName: string;
      accessType: DocuFolderAccessType;
      roleIds: number[];
    }) =>
      apis.updateFolder(payload.folderId, {
        entityType,
        entityId,
        parentFolderId: payload.parentFolderId ?? null,
        folderName: payload.folderName,
        accessType: payload.accessType,
        roleIds: payload.accessType === "SHARED" ? payload.roleIds : [],
      }),
    onSuccess: async (updated) => {
      setEditFolderDialogOpen(false);
      setEditFolderName("");
      setEditFolderAccessType("PUBLIC");
      setEditFolderRoleIds([]);
      await queryClient.invalidateQueries({
        queryKey: documentManagerKeys.folders,
      });
      if (updated && typeof updated.id === "number") {
        const rid = updated.roleIds;
        const roleIdsArr = Array.isArray(rid)
          ? rid
          : rid != null
            ? Array.from(rid as Iterable<number>)
            : [];
        setFolderTrail((prev) =>
          prev.map((f) =>
            f.id === updated.id
              ? {
                  ...f,
                  folderName: updated.folderName,
                  accessType: updated.accessType ?? f.accessType,
                  roleIds: roleIdsArr,
                  totalDocumentCount: updated.totalDocumentCount ?? f.totalDocumentCount,
                }
              : f,
          ),
        );
      }
      showToast.success({ title: "Folder updated" });
    },
    onError: (err: unknown) => {
      const msg = axios.isAxiosError(err)
        ? String(
            (err.response?.data as { message?: string } | undefined)?.message ??
              err.message,
          )
        : "Could not update folder.";
      showToast.error({ title: "Update folder failed", description: msg });
    },
  });

  useEffect(() => {
    if (newFolderAccessType !== "SHARED" && newFolderRoleIds.length > 0) {
      setNewFolderRoleIds([]);
    }
  }, [newFolderAccessType, newFolderRoleIds.length]);

  useEffect(() => {
    if (editFolderAccessType !== "SHARED" && editFolderRoleIds.length > 0) {
      setEditFolderRoleIds([]);
    }
  }, [editFolderAccessType, editFolderRoleIds.length]);

  useEffect(() => {
    if (!editFolderDialogOpen || !currentFolder) return;
    setEditFolderName(currentFolder.folderName);
    setEditFolderAccessType(currentFolder.accessType ?? "PUBLIC");
    const ids = currentFolder.roleIds;
    setEditFolderRoleIds(Array.isArray(ids) ? [...ids] : []);
  }, [editFolderDialogOpen, currentFolder?.id]);

  const canCreateFolder =
    !!newFolderName.trim() &&
    !createFolderMutation.isPending &&
    (newFolderAccessType !== "SHARED" || newFolderRoleIds.length > 0);

  function resetCreateFolderForm() {
    setNewFolderName("");
    setNewFolderAccessType("PUBLIC");
    setNewFolderRoleIds([]);
  }

  function resetEditFolderForm() {
    setEditFolderName("");
    setEditFolderAccessType("PUBLIC");
    setEditFolderRoleIds([]);
  }

  const canSaveEditFolder =
    !!editFolderName.trim() &&
    !updateFolderMutation.isPending &&
    currentFolder != null &&
    (editFolderAccessType !== "SHARED" || editFolderRoleIds.length > 0);

  const filterTypeSelectOptions = resolvedDocumentTypeOptions;

  const deleteFolderMutation = useMutation({
    mutationFn: (id: number) => apis.deleteFolder(id),
    onSuccess: async () => {
      if (folderDeleteTarget?.id === currentFolderId) {
        setCurrentFolderId(null);
        setFolderTrail([]);
      }
      await queryClient.invalidateQueries({
        queryKey: documentManagerKeys.folders,
      });
      await queryClient.invalidateQueries({
        queryKey: documentManagerKeys.documents,
      });
      setFolderDeleteTarget(null);
      showToast.success({ title: "Folder deleted" });
    },
    onError: (err: unknown) => {
      const msg = axios.isAxiosError(err)
        ? (err.response?.data as { message?: string } | undefined)?.message ??
          err.message ??
          "Could not delete folder."
        : "Could not delete folder.";
      // Close confirm modal on failure so UI does not get stuck.
      setFolderDeleteTarget(null);
      showToast.error({ title: "Delete folder failed", description: msg });
    },
  });

  const moveDocumentMutation = useMutation({
    mutationFn: (payload: { id: number; folderId: number | null }) =>
      apis.moveDocumentFolder(payload.id, { folderId: payload.folderId }),
    onSuccess: async () => {
      setMoveTarget(null);
      await queryClient.invalidateQueries({
        queryKey: documentManagerKeys.documents,
      });
      showToast.success({ title: "File moved successfully" });
    },
    onError: (err: unknown) => {
      const msg = axios.isAxiosError(err)
        ? (err.response?.data as { message?: string } | undefined)?.message ??
          err.message
        : "Could not move file.";
      showToast.error({ title: "Move file failed", description: msg });
    },
  });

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
    <div className="space-y-5 px-1 sm:px-0">
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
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

      <div className="space-y-2 pb-1">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Select value={filterType} onValueChange={setFilterType}>
            <SelectTrigger className="w-full sm:w-[160px]">
              <SelectValue placeholder="All types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All types</SelectItem>
              {filterTypeSelectOptions.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-block size-2 rounded-sm"
                      style={{
                        backgroundColor: opt.color,
                      }}
                    />
                    {opt.label}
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
        {!documentTypeCodesQuery.isLoading &&
        resolvedDocumentTypeOptions.length === 0 ? (
          <p className="text-xs text-amber-700">
            No document types exist yet. Add code values with category
            DOCUMENT_TYPE.
          </p>
        ) : null}
      </div>

      <div className="space-y-5 rounded-xl border border-stone-200 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5 text-xs text-stone-500">
            <button
              type="button"
              onClick={() => {
                setCurrentFolderId(null);
                setFolderTrail([]);
              }}
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 hover:bg-stone-100"
            >
              <Home className="size-3.5" />
              Root
            </button>
            {folderTrail.map((folder, index) => (
              <div key={folder.id} className="flex items-center gap-1.5">
                <ChevronRight className="size-3.5 text-stone-400" />
                <button
                  type="button"
                  onClick={() => {
                    setCurrentFolderId(folder.id);
                    setFolderTrail((prev) => prev.slice(0, index + 1));
                  }}
                  className="truncate rounded-md px-1.5 py-1 hover:bg-stone-100"
                  title={folder.folderName}
                >
                  {folder.folderName}
                </button>
              </div>
            ))}
          </div>

          {!readOnly ? (
            <div className="flex items-center gap-2">
              {canEditCurrentFolder ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-8 gap-1.5"
                  onClick={() => setEditFolderDialogOpen(true)}
                >
                  <Pencil className="size-3.5" />
                  Edit folder
                </Button>
              ) : null}
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-8 gap-1.5"
                onClick={() => setCreateFolderDialogOpen(true)}
              >
                <FolderPlus className="size-3.5" />
                New folder
              </Button>
            </div>
          ) : null}
        </div>

        {foldersQuery.isLoading ? (
          <p className="text-xs text-stone-400">Loading folders…</p>
        ) : null}

        {!foldersQuery.isLoading && visibleFolders.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleFolders.map((folder) => (
              <div
                key={folder.id}
                className="group relative overflow-hidden rounded-2xl border border-stone-200 bg-white transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg"
              >
                <button
                  type="button"
                  onClick={() => {
                    setCurrentFolderId(folder.id);
                    setFolderTrail((prev) => {
                      const idx = prev.findIndex((p) => p.id === folder.id);
                      if (idx >= 0) {
                        return prev.slice(0, idx + 1);
                      }
                      return [...prev, folder];
                    });
                  }}
                  className="w-full p-4 text-left"
                >
                  {(() => {
                    const access = folder.accessType ?? "PUBLIC";
                    const accessToken =
                      access === "PRIVATE"
                        ? {
                            iconBg: "bg-rose-100 text-rose-700 group-hover:bg-rose-200",
                            badge: "bg-rose-100 text-rose-700",
                          }
                        : access === "SHARED"
                          ? {
                              iconBg: "bg-sky-100 text-sky-700 group-hover:bg-sky-200",
                              badge: "bg-sky-100 text-sky-700",
                            }
                          : {
                              iconBg: "bg-violet-100 text-violet-700 group-hover:bg-violet-200",
                              badge: "bg-violet-100 text-violet-700",
                            };
                    return (
                      <>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={`mt-0.5 rounded-xl p-2.5 transition-colors ${accessToken.iconBg}`}
                      >
                        <FolderOpen className="size-5" />
                      </span>
                      <span className="min-w-0">
                        <span
                          className="block truncate text-[15px] font-semibold text-stone-900"
                          title={folder.folderName}
                        >
                          {folder.folderName}
                        </span>
                        <span className="mt-1 block text-[12px] text-stone-500">
                          {(folder.totalDocumentCount ?? 0) === 1
                            ? "1 file"
                            : `${folder.totalDocumentCount ?? 0} files`}
                        </span>
                      </span>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${accessToken.badge}`}
                    >
                      {access}
                    </span>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3">
                    <span className="text-[11px] font-medium text-stone-500">
                      Folder
                    </span>
                    <span className="text-[11px] font-medium text-primary group-hover:underline">
                      Open
                    </span>
                  </div>
                      </>
                    );
                  })()}
                </button>
              </div>
            ))}
          </div>
        ) : null}

        {!foldersQuery.isLoading && visibleFolders.length === 0 ? (
          <p className="text-xs text-stone-400">
            {currentFolderId == null
              ? "No folders yet. Create one to better organize files."
              : "No subfolders here yet."}
          </p>
        ) : null}

        {currentFolder != null &&
        (currentFolder.accessType ?? "PUBLIC") === "SHARED" &&
        (currentFolder.roleIds?.length ?? 0) > 0 ? (
          <div className="rounded-lg border border-blue-100 bg-blue-50/70 px-3 py-2">
            <p className="text-xs font-medium text-blue-800">
              Shared access roles
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {currentFolder.roleIds!.map((roleId) => {
                const role = allRoleOptions.find((r) => r.id === roleId);
                return (
                  <span
                    key={roleId}
                    className="rounded-full border border-blue-200 bg-white px-2 py-0.5 text-[11px] font-medium text-blue-700"
                    title={role?.name ?? `Role #${roleId}`}
                  >
                    {role?.name ?? `Role #${roleId}`}
                  </span>
                );
              })}
            </div>
          </div>
        ) : null}

        <div className="border-t border-stone-100 pt-5">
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
                onRequestMove={(d) => {
                  setMoveTarget(d);
                  setMoveFolderValue(
                    d.folderId == null ? "ROOT" : String(d.folderId),
                  );
                }}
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
        </div>
      </div>

      <UploadDocumentsModal
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        entityType={entityType}
        entityId={entityId}
        folderId={currentFolderId}
        prtyApiOrigin={prtyOrigin}
        getAccessToken={tokenGetter}
        allowedDocumentTypes={allowedDocumentTypes}
        showDocumentTypesEmptyHint={
          !documentTypeCodesQuery.isLoading &&
          resolvedDocumentTypeOptions.length === 0
        }
        documentTypeManageDialog={documentTypeManageDialog}
        uploadedBy={uploadedBy}
        apis={apis}
        onUploadsFinished={() => {
          void queryClient.invalidateQueries({
            queryKey: documentManagerKeys.entity(entityType, entityId),
          });
          void queryClient.invalidateQueries({
            queryKey: documentManagerKeys.folderEntity(entityType, entityId),
          });
        }}
      />

      <Dialog
        open={createFolderDialogOpen}
        onOpenChange={(open) => {
          setCreateFolderDialogOpen(open);
          if (!open) {
            resetCreateFolderForm();
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create folder</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Folder name</Label>
              <Input
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Enter folder name"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Access</Label>
              <Select
                value={newFolderAccessType}
                onValueChange={(value) =>
                  setNewFolderAccessType(value as DocuFolderAccessType)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select access" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PUBLIC">Public</SelectItem>
                  <SelectItem value="PRIVATE">Private (created user only)</SelectItem>
                  <SelectItem value="SHARED">Shared (assigned roles only)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {newFolderAccessType === "SHARED" ? (
              <div className="space-y-2">
                <Label>Roles</Label>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button type="button" variant="outline" className="w-full justify-start">
                      {newFolderRoleIds.length > 0
                        ? `${newFolderRoleIds.length} role(s) selected`
                        : "Select roles"}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-[280px]">
                    {roleOptions.map((role) => {
                      const checked = newFolderRoleIds.includes(role.id);
                      return (
                        <DropdownMenuCheckboxItem
                          key={role.id}
                          checked={checked}
                          onCheckedChange={(nextChecked) => {
                            setNewFolderRoleIds((prev) => {
                              if (nextChecked) {
                                if (prev.includes(role.id)) return prev;
                                return [...prev, role.id];
                              }
                              return prev.filter((id) => id !== role.id);
                            });
                          }}
                        >
                          {role.name}
                        </DropdownMenuCheckboxItem>
                      );
                    })}
                  </DropdownMenuContent>
                </DropdownMenu>
                {newFolderRoleIds.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {newFolderRoleIds.map((roleId) => {
                      const role = roleOptions.find((r) => r.id === roleId);
                      if (!role) return null;
                      return (
                        <span
                          key={role.id}
                          className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-stone-50 px-2 py-0.5 text-xs"
                        >
                          {role.name}
                          <button
                            type="button"
                            className="rounded p-0.5 text-stone-500 hover:bg-stone-200 hover:text-stone-800"
                            onClick={() =>
                              setNewFolderRoleIds((prev) =>
                                prev.filter((id) => id !== role.id),
                              )
                            }
                            aria-label={`Remove ${role.name}`}
                          >
                            <X className="size-3" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-amber-700">
                    Select at least one role for shared access.
                  </p>
                )}
              </div>
            ) : null}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setCreateFolderDialogOpen(false);
                resetCreateFolderForm();
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!canCreateFolder}
              onClick={async () => {
                const name = newFolderName.trim();
                if (!name) return;
                await createFolderMutation.mutateAsync({
                  folderName: name,
                  accessType: newFolderAccessType,
                  roleIds: newFolderRoleIds,
                });
                setCreateFolderDialogOpen(false);
                resetCreateFolderForm();
              }}
            >
              {createFolderMutation.isPending ? "Creating..." : "Create folder"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={editFolderDialogOpen}
        onOpenChange={(open) => {
          setEditFolderDialogOpen(open);
          if (!open) {
            resetEditFolderForm();
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit folder</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Folder name</Label>
              <Input
                value={editFolderName}
                onChange={(e) => setEditFolderName(e.target.value)}
                placeholder="Enter folder name"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Access</Label>
              <Select
                value={editFolderAccessType}
                onValueChange={(value) =>
                  setEditFolderAccessType(value as DocuFolderAccessType)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select access" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PUBLIC">Public</SelectItem>
                  <SelectItem value="PRIVATE">Private (created user only)</SelectItem>
                  <SelectItem value="SHARED">Shared (assigned roles only)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {editFolderAccessType === "SHARED" ? (
              <div className="space-y-2">
                <Label>Roles</Label>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full justify-start"
                    >
                      {editFolderRoleIds.length > 0
                        ? `${editFolderRoleIds.length} role(s) selected`
                        : "Select roles"}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-[280px]">
                    {roleOptions.map((role) => {
                      const checked = editFolderRoleIds.includes(role.id);
                      return (
                        <DropdownMenuCheckboxItem
                          key={role.id}
                          checked={checked}
                          onCheckedChange={(nextChecked) => {
                            setEditFolderRoleIds((prev) => {
                              if (nextChecked) {
                                if (prev.includes(role.id)) return prev;
                                return [...prev, role.id];
                              }
                              return prev.filter((id) => id !== role.id);
                            });
                          }}
                        >
                          {role.name}
                        </DropdownMenuCheckboxItem>
                      );
                    })}
                  </DropdownMenuContent>
                </DropdownMenu>
                {editFolderRoleIds.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {editFolderRoleIds.map((roleId) => {
                      const role = roleOptions.find((r) => r.id === roleId);
                      if (!role) {
                        const fallback = allRoleOptions.find((r) => r.id === roleId);
                        return (
                          <span
                            key={roleId}
                            className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-stone-50 px-2 py-0.5 text-xs"
                          >
                            {fallback?.name ?? `Role #${roleId}`}
                          </span>
                        );
                      }
                      return (
                        <span
                          key={role.id}
                          className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-stone-50 px-2 py-0.5 text-xs"
                        >
                          {role.name}
                          <button
                            type="button"
                            className="rounded p-0.5 text-stone-500 hover:bg-stone-200 hover:text-stone-800"
                            onClick={() =>
                              setEditFolderRoleIds((prev) =>
                                prev.filter((id) => id !== role.id),
                              )
                            }
                            aria-label={`Remove ${role.name}`}
                          >
                            <X className="size-3" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-amber-700">
                    Select at least one role for shared access.
                  </p>
                )}
              </div>
            ) : null}
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setEditFolderDialogOpen(false);
                resetEditFolderForm();
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!canSaveEditFolder}
              onClick={async () => {
                if (!currentFolder) return;
                const name = editFolderName.trim();
                if (!name) return;
                await updateFolderMutation.mutateAsync({
                  folderId: currentFolder.id,
                  parentFolderId: currentFolder.parentFolderId ?? null,
                  folderName: name,
                  accessType: editFolderAccessType,
                  roleIds: editFolderRoleIds,
                });
              }}
            >
              {updateFolderMutation.isPending ? "Saving…" : "Save changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmAlertModal
        open={folderDeleteTarget != null}
        onOpenChange={(o) => !o && setFolderDeleteTarget(null)}
        title="Delete folder?"
        description={
          folderDeleteTarget
            ? `You are deleting “${folderDeleteTarget.folderName}”. This action cannot be undone.`
            : undefined
        }
        confirmLabel="Delete"
        destructive
        pending={deleteFolderMutation.isPending}
        onConfirm={async () => {
          const id = folderDeleteTarget?.id;
          if (id == null) return;
          await deleteFolderMutation.mutateAsync(id);
        }}
      />

      <Dialog
        open={moveTarget != null}
        onOpenChange={(open) => !open && setMoveTarget(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Move file to folder</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <p className="text-xs text-stone-500">
              {moveTarget ? `File: ${moveTarget.fileName}` : ""}
            </p>
            <Select value={moveFolderValue} onValueChange={setMoveFolderValue}>
              <SelectTrigger>
                <SelectValue placeholder="Select target folder" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ROOT">Root (no folder)</SelectItem>
                {allFolders.map((folder) => (
                  <SelectItem key={folder.id} value={String(folder.id)}>
                    {folder.folderName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setMoveTarget(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={moveDocumentMutation.isPending || moveTarget == null}
              onClick={async () => {
                if (!moveTarget) return;
                const folderId =
                  moveFolderValue === "ROOT"
                    ? null
                    : Number.parseInt(moveFolderValue, 10);
                if (Number.isNaN(folderId as number) && moveFolderValue !== "ROOT") {
                  showToast.error({
                    title: "Move file failed",
                    description: "Please select a valid destination folder.",
                  });
                  return;
                }
                await moveDocumentMutation.mutateAsync({
                  id: moveTarget.id,
                  folderId,
                });
              }}
            >
              {moveDocumentMutation.isPending ? "Moving..." : "Move"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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

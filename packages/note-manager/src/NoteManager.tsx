import { appEnv } from "@repo/config/public-env";
import { getAccessToken as getAccessTokenFromCookies } from "@repo/auth-shared";
import { usePagination } from "@repo/hooks";
import {
  Button,
  ConfirmAlertModal,
  ErrorState,
  Input,
  showToast,
} from "@repo/ui";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import axios from "axios";
import { NotebookPen, Plus, Search, StickyNote } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { createNoteApis } from "./api/create-note-apis";
import { NoteCard } from "./components/NoteCard";
import { NoteEditorDialog, type NoteEditorSubmit } from "./components/NoteEditorDialog";
import { NotePaginationBar } from "./components/NotePaginationBar";
import { htmlToPlainText } from "./lib/html-to-text";
import { noteManagerKeys } from "./query-keys";
import type {
  EntityType,
  NoteDto,
  NotePageableRequest,
  NotesPageableFilter,
} from "./types";

export type NoteManagerProps = {
  entityType: EntityType;
  entityId: number;
  title?: string;
  readOnly?: boolean;
  /** Override document service origin (notes live in lily; default `appEnv.docuApiOrigin`). */
  docuApiOrigin?: string;
  /** Override file service origin for rich-text image uploads (default `appEnv.fileApiOrigin`). */
  fileApiOrigin?: string;
  getAccessToken?: () => string | null | undefined;
  defaultPageSize?: number;
  pageSizeOptions?: number[];
  paginationPageParam?: string;
  paginationPageSizeParam?: string;
};

const PINNED_FILTERS = [
  { value: "ALL", label: "All notes" },
  { value: "PINNED", label: "Pinned only" },
] as const;
type PinnedFilter = (typeof PINNED_FILTERS)[number]["value"];

/** Pinned first, then by the server order (updatedAt DESC) within the page. */
function sortPinnedFirst(notes: NoteDto[]): NoteDto[] {
  return [...notes].sort((a, b) => Number(b.pinned) - Number(a.pinned));
}

export function NoteManager({
  entityType,
  entityId,
  title = "Notes",
  readOnly = false,
  docuApiOrigin: docuOriginProp,
  fileApiOrigin: fileOriginProp,
  getAccessToken: getAccessTokenProp,
  defaultPageSize = 6,
  pageSizeOptions = [6, 12, 24, 48],
  paginationPageParam,
  paginationPageSizeParam,
}: NoteManagerProps) {
  const queryClient = useQueryClient();
  const [editorOpen, setEditorOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<NoteDto | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<NoteDto | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [pinnedFilter, setPinnedFilter] = useState<PinnedFilter>("ALL");

  const maxPageSizeFromOptions = Math.max(1, ...pageSizeOptions, defaultPageSize);
  const { page, pageSize, setPage, setPageSize } = usePagination({
    pageParam: paginationPageParam,
    pageSizeParam: paginationPageSizeParam,
    defaultPage: 1,
    defaultPageSize,
    maxPageSize: Math.min(500, maxPageSizeFromOptions),
  });

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(searchQuery.trim()), 300);
    return () => window.clearTimeout(t);
  }, [searchQuery]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, pinnedFilter, entityId, entityType, setPage]);

  const docuOrigin = docuOriginProp ?? appEnv.docuApiOrigin;
  const fileOrigin = fileOriginProp ?? appEnv.fileApiOrigin;

  const tokenGetter = useMemo(
    () => getAccessTokenProp ?? (() => getAccessTokenFromCookies() ?? undefined),
    [getAccessTokenProp],
  );

  const apis = useMemo(
    () =>
      createNoteApis({
        docuApiOrigin: docuOrigin,
        fileApiOrigin: fileOrigin,
        getAccessToken: tokenGetter,
      }),
    [docuOrigin, fileOrigin, tokenGetter],
  );

  const currentUserIdQuery = useQuery({
    queryKey: ["note-manager", "current-user-id"],
    queryFn: () => apis.getCurrentUserId(),
    enabled: !readOnly,
    staleTime: 60_000,
  });
  const currentUserId = currentUserIdQuery.data ?? null;

  const pageableRequest = useMemo((): NotePageableRequest => {
    const filter: NotesPageableFilter = { entityType, entityId };
    if (pinnedFilter === "PINNED") filter.pinned = true;
    if (debouncedSearch) filter.title = debouncedSearch;
    return {
      pageNumber: page,
      pageSize,
      sortBy: "updatedAt",
      sortOrder: "DESC",
      filter,
    };
  }, [debouncedSearch, entityId, entityType, page, pageSize, pinnedFilter]);

  const listQuery = useQuery({
    queryKey: noteManagerKeys.pageable(pageableRequest),
    queryFn: () => apis.pageable(pageableRequest),
    enabled: Number.isFinite(entityId) && entityId >= 0,
    placeholderData: keepPreviousData,
  });

  const pageData = listQuery.data;
  const notes = useMemo(() => sortPinnedFirst(pageData?.data ?? []), [pageData?.data]);
  const totalCount = pageData?.meta?.totalElements ?? 0;
  const totalPages = pageData?.meta?.totalPages ?? 1;

  useEffect(() => {
    if (!listQuery.isSuccess) return;
    if (notes.length === 0 && page > 1) {
      setPage(Math.max(1, totalPages));
    }
  }, [notes.length, listQuery.isSuccess, page, totalPages, setPage]);

  function invalidate() {
    return queryClient.invalidateQueries({
      queryKey: noteManagerKeys.entity(entityType, entityId),
    });
  }

  function describeError(err: unknown, fallback: string): string {
    if (axios.isAxiosError(err)) {
      return (
        (err.response?.data as { message?: string } | undefined)?.message ??
        err.message ??
        fallback
      );
    }
    return fallback;
  }

  const createMutation = useMutation({
    mutationFn: (values: NoteEditorSubmit) =>
      apis.createNote({
        entityType,
        entityId,
        title: values.title || null,
        contentHtml: values.contentHtml || null,
        contentText: htmlToPlainText(values.contentHtml) || null,
        color: values.color,
        pinned: values.pinned,
        createdByUserId: currentUserId,
      }),
    onSuccess: async () => {
      await invalidate();
      showToast.success({ title: "Note added" });
    },
    onError: (err) =>
      showToast.error({
        title: "Could not add note",
        description: describeError(err, "Please try again."),
      }),
  });

  const updateMutation = useMutation({
    mutationFn: (payload: { id: number; values: NoteEditorSubmit }) =>
      apis.updateNote(payload.id, {
        entityType,
        entityId,
        title: payload.values.title || null,
        contentHtml: payload.values.contentHtml || null,
        contentText: htmlToPlainText(payload.values.contentHtml) || null,
        color: payload.values.color,
        pinned: payload.values.pinned,
        updatedByUserId: currentUserId,
      }),
    onSuccess: async () => {
      await invalidate();
      showToast.success({ title: "Note updated" });
    },
    onError: (err) =>
      showToast.error({
        title: "Could not update note",
        description: describeError(err, "Please try again."),
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apis.deleteNote(id),
    onSuccess: async () => {
      setDeleteTarget(null);
      await invalidate();
      showToast.success({ title: "Note removed" });
    },
    onError: (err) => {
      setDeleteTarget(null);
      showToast.error({
        title: "Delete failed",
        description: describeError(err, "Could not delete the note."),
      });
    },
  });

  const pinMutation = useMutation({
    mutationFn: (payload: { id: number; pinned: boolean }) =>
      apis.setPinned(payload.id, payload.pinned),
    onSuccess: async () => {
      await invalidate();
    },
    onError: (err) =>
      showToast.error({
        title: "Could not update pin",
        description: describeError(err, "Please try again."),
      }),
  });

  function openCreate() {
    setEditTarget(null);
    setEditorOpen(true);
  }

  function openEdit(note: NoteDto) {
    setEditTarget(note);
    setEditorOpen(true);
  }

  const editorPending = createMutation.isPending || updateMutation.isPending;
  const hasFilters = pinnedFilter !== "ALL" || debouncedSearch.length > 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-medium text-foreground">{title}</h3>
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
            {totalCount}
          </span>
        </div>
        {!readOnly ? (
          <Button type="button" size="sm" className="gap-1.5" onClick={openCreate}>
            <Plus className="size-4" aria-hidden />
            Add note
          </Button>
        ) : null}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div
          className="inline-flex rounded-lg border border-border bg-muted/40 p-1"
          role="tablist"
          aria-label="Filter notes"
        >
          {PINNED_FILTERS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              role="tab"
              aria-selected={pinnedFilter === opt.value}
              onClick={() => setPinnedFilter(opt.value)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                pinnedFilter === opt.value
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            placeholder="Search by title…"
            className="pl-9"
            value={searchQuery}
            aria-label="Search notes by title"
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="rounded-xl border border-border bg-background p-4 sm:p-5">
        {listQuery.isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="space-y-3 rounded-xl border border-border p-4">
                <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
                <div className="h-3 w-full animate-pulse rounded bg-muted" />
                <div className="h-3 w-4/5 animate-pulse rounded bg-muted" />
                <div className="h-3 w-1/3 animate-pulse rounded bg-muted/70" />
              </div>
            ))}
          </div>
        ) : listQuery.isError ? (
          <ErrorState
            title="Could not load notes"
            description={
              axios.isAxiosError(listQuery.error)
                ? String(listQuery.error.message)
                : "Something went wrong."
            }
            onRetry={() => void listQuery.refetch()}
          />
        ) : totalCount === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-xl bg-muted">
              <StickyNote className="size-5 text-muted-foreground" aria-hidden />
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">No notes yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {hasFilters
                  ? "No notes match your filters."
                  : "Capture context, decisions, and reminders here."}
              </p>
            </div>
            {!readOnly && !hasFilters ? (
              <Button type="button" size="sm" className="mt-1 gap-1.5" onClick={openCreate}>
                <NotebookPen className="size-4" aria-hidden />
                Write the first note
              </Button>
            ) : null}
            {hasFilters ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setPinnedFilter("ALL");
                  setSearchQuery("");
                }}
              >
                Clear filters
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {notes.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  readOnly={readOnly}
                  onEdit={openEdit}
                  onDelete={setDeleteTarget}
                  onTogglePin={(n) =>
                    pinMutation.mutate({ id: n.id, pinned: !n.pinned })
                  }
                  pinPending={pinMutation.isPending}
                />
              ))}
            </div>
            <NotePaginationBar
              pageNumber={page}
              pageSize={pageSize}
              totalPages={totalPages}
              totalCount={totalCount}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
              pageSizeOptions={pageSizeOptions}
              isLoading={listQuery.isFetching}
            />
          </div>
        )}
      </div>

      <NoteEditorDialog
        open={editorOpen}
        onOpenChange={setEditorOpen}
        mode={editTarget ? "edit" : "create"}
        note={editTarget}
        onUploadImage={(file) => apis.uploadImage(file)}
        pending={editorPending}
        onSubmit={async (values) => {
          if (editTarget) {
            await updateMutation.mutateAsync({ id: editTarget.id, values });
          } else {
            await createMutation.mutateAsync(values);
          }
          setEditorOpen(false);
        }}
      />

      <ConfirmAlertModal
        open={deleteTarget != null}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete note?"
        description={
          deleteTarget
            ? `This will permanently remove “${deleteTarget.title?.trim() || "this note"}”. This action cannot be undone.`
            : undefined
        }
        confirmLabel="Delete"
        destructive
        pending={deleteMutation.isPending}
        onConfirm={async () => {
          if (deleteTarget?.id == null) return;
          await deleteMutation.mutateAsync(deleteTarget.id);
        }}
      />
    </div>
  );
}

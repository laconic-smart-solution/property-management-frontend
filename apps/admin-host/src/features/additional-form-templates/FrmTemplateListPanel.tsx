import { frmTemplateErrorMessage } from "@/features/additional-form-templates/frm-template-validation";
import {
  createContractApis,
  useDeleteFrmFormMutation,
  useFrmFormsPageableQuery,
} from "@repo/contract";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  Input,
  Label,
  showToast,
} from "@repo/ui";
import { Loader2, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

const PAGE_SIZE = 20;

export function FrmTemplateListPanel() {
  const apis = useMemo(() => createContractApis(), []);
  const [page, setPage] = useState(1);
  const [nameDraft, setNameDraft] = useState("");
  const [nameFilter, setNameFilter] = useState("");

  useEffect(() => {
    const t = window.setTimeout(() => setNameFilter(nameDraft.trim()), 400);
    return () => window.clearTimeout(t);
  }, [nameDraft]);

  useEffect(() => {
    setPage(1);
  }, [nameFilter]);

  const pageRequest = useMemo(
    () =>
      ({
        pageNumber: page,
        pageSize: PAGE_SIZE,
        sortBy: "name",
        sortOrder: "ASC",
        ...(nameFilter ? { filter: { name: nameFilter } } : { filter: {} }),
      }) as const,
    [page, nameFilter],
  );

  const listQ = useFrmFormsPageableQuery(apis, pageRequest);
  const deleteMut = useDeleteFrmFormMutation(apis);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const items = listQ.data?.items ?? [];
  const meta = listQ.data?.meta;
  const totalPages = Math.max(1, Number(meta?.totalPages ?? 1));
  const totalElements = Number(meta?.totalElements ?? items.length);
  const hasPrev = page > 1;
  const hasNext = page < totalPages;

  async function confirmDelete() {
    if (deleteId == null) return;
    try {
      await deleteMut.mutateAsync(deleteId);
      showToast.success({ title: "Template deleted" });
      setDeleteId(null);
    } catch (e) {
      showToast.error({
        title: "Delete failed",
        description: frmTemplateErrorMessage(e),
      });
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Templates are used as additional forms on service contracts (Lily FRM API).
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5"
            disabled={listQ.isFetching}
            onClick={() => void listQ.refetch()}
          >
            <RefreshCw className={`size-3.5 ${listQ.isFetching ? "animate-spin" : ""}`} aria-hidden />
            Refresh
          </Button>
          <Button type="button" size="sm" className="gap-1.5" asChild>
            <Link to="/additional-forms/new">
              <Plus className="size-3.5" aria-hidden />
              New template
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[200px] max-w-md flex-1 space-y-1.5">
          <Label htmlFor="frm-template-search" className="text-xs text-muted-foreground">
            Search by name
          </Label>
          <Input
            id="frm-template-search"
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            placeholder="Filter templates…"
            className="h-9"
          />
        </div>
      </div>

      {listQ.isLoading ? (
        <div
          className="flex min-h-[280px] flex-col items-center justify-center gap-3 text-muted-foreground"
          role="status"
          aria-live="polite"
        >
          <Loader2 className="size-10 animate-spin" aria-hidden />
          <span className="text-sm">Loading templates…</span>
        </div>
      ) : listQ.isError ? (
        <p className="text-sm text-destructive">
          Could not load templates.{" "}
          <button type="button" className="font-medium underline" onClick={() => void listQ.refetch()}>
            Try again
          </button>
        </p>
      ) : items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border bg-muted/30 px-4 py-8 text-center text-sm text-muted-foreground">
          {nameFilter
            ? "No templates match your search."
            : "No form templates yet. Create one to attach to contracts."}
        </p>
      ) : (
        <ul className="space-y-2">
          {items.map((f) => (
            <li
              key={f.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-background px-4 py-3 text-sm shadow-sm"
            >
              <div>
                <div className="font-medium text-foreground">{f.name}</div>
                <div className="mt-0.5 font-mono text-xs text-muted-foreground">
                  #{f.id} · {f.inputs?.length ?? 0} field{(f.inputs?.length ?? 0) === 1 ? "" : "s"}
                </div>
              </div>
              <div className="flex gap-1">
                <Button type="button" variant="outline" size="sm" className="gap-1" asChild>
                  <Link to={`/additional-forms/${f.id}/edit`}>
                    <Pencil className="size-3.5" aria-hidden />
                    Edit
                  </Link>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1 text-destructive hover:text-destructive"
                  onClick={() => setDeleteId(f.id)}
                >
                  <Trash2 className="size-3.5" aria-hidden />
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {!listQ.isLoading && !listQ.isError && items.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p className="text-xs text-muted-foreground">
            {totalElements > 0 ? (
              <>
                Page {page} of {totalPages}
                <span className="text-stone-400"> · </span>
                {totalElements} template{totalElements === 1 ? "" : "s"}
              </>
            ) : null}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!hasPrev || listQ.isFetching}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!hasNext || listQ.isFetching}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}

      <AlertDialog open={deleteId != null} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this template?</AlertDialogTitle>
            <AlertDialogDescription>
              Contracts referencing this template may be affected. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMut.isPending}>Cancel</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={deleteMut.isPending}
              onClick={() => void confirmDelete()}
            >
              {deleteMut.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                  Deleting…
                </>
              ) : (
                "Delete"
              )}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

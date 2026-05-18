import { PageHeader } from "@/components/shell/PageHeader";
import { FrmTemplateFieldBuilder } from "@/features/additional-form-templates/FrmTemplateFieldBuilder";
import { FrmTemplateLivePreview } from "@/features/additional-form-templates/FrmTemplateLivePreview";
import {
  emptyFrmTemplateDraft,
  frmFormDtoToUpsert,
  normalizeUpsertBody,
} from "@/features/additional-form-templates/frm-template-mappers";
import {
  frmTemplateErrorMessage,
  validateFrmTemplateUpsert,
} from "@/features/additional-form-templates/frm-template-validation";
import {
  createContractApis,
  useCreateFrmFormMutation,
  useFrmFormQuery,
  useUpdateFrmFormMutation,
  type FrmFormUpsertBody,
} from "@repo/contract";
import { Button, showToast } from "@repo/ui";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

export function AdditionalFormTemplateEditorPage() {
  const { templateId: templateIdParam } = useParams<{ templateId: string }>();
  const navigate = useNavigate();
  const isCreate = templateIdParam === undefined;
  const templateId = templateIdParam != null ? Number(templateIdParam) : NaN;
  const idValid = Number.isInteger(templateId) && templateId > 0;

  const apis = useMemo(() => createContractApis(), []);
  const detailQ = useFrmFormQuery(apis, !isCreate && idValid ? templateId : null);
  const createMut = useCreateFrmFormMutation(apis);
  const updateMut = useUpdateFrmFormMutation(apis);

  const [draft, setDraft] = useState<FrmFormUpsertBody>(() => emptyFrmTemplateDraft());
  const [hydratedId, setHydratedId] = useState<number | null>(null);

  useEffect(() => {
    if (isCreate) {
      setDraft(emptyFrmTemplateDraft());
      setHydratedId(null);
      return;
    }
    if (!idValid) {
      setHydratedId(null);
      return;
    }
    if (detailQ.data?.id === templateId) {
      setDraft(frmFormDtoToUpsert(detailQ.data));
      setHydratedId(templateId);
    }
  }, [isCreate, idValid, templateId, detailQ.data]);

  const loadError = !isCreate && idValid && detailQ.isError;
  const loadPending = !isCreate && idValid && detailQ.isFetching && hydratedId !== templateId;

  async function onSave() {
    const normalized = normalizeUpsertBody(draft);
    const err = validateFrmTemplateUpsert(normalized);
    if (err) {
      showToast.error({ title: "Cannot save", description: err });
      return;
    }
    try {
      if (isCreate) {
        await createMut.mutateAsync(normalized);
        showToast.success({ title: "Template created" });
      } else if (idValid) {
        await updateMut.mutateAsync({ id: templateId, body: normalized });
        showToast.success({ title: "Template updated" });
      }
      void navigate("/additional-forms");
    } catch (e) {
      showToast.error({
        title: "Save failed",
        description: frmTemplateErrorMessage(e),
      });
    }
  }

  const saving = createMut.isPending || updateMut.isPending;
  const title = isCreate ? "New template" : "Edit template";

  if (!isCreate && !idValid) {
    return (
      <div className="space-y-6">
        <PageHeader
          breadcrumbs={[
            { label: "Additional form templates", to: "/additional-forms" },
            { label: "Invalid link" },
          ]}
          title="Template not found"
          description="The template id in the URL is not valid."
        />
        <Button variant="outline" asChild>
          <Link to="/additional-forms">Back to list</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          { label: "Additional form templates", to: "/additional-forms" },
          { label: title },
        ]}
        title={title}
        description="Define fields for contract additional forms. Each new field gets a stable internal key (field_1, field_2, …) used to store answers—no manual setup needed."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" className="gap-1.5" asChild>
              <Link to="/additional-forms">
                <ArrowLeft className="size-3.5" aria-hidden />
                Back
              </Link>
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={saving || loadPending || loadError}
              onClick={() => void onSave()}
            >
              {saving ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                  Saving…
                </>
              ) : (
                "Save"
              )}
            </Button>
          </div>
        }
      />

      {loadError ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center text-sm">
          <p className="text-destructive">Could not load this template.</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => void detailQ.refetch()}
          >
            Retry
          </Button>
        </div>
      ) : loadPending ? (
        <div className="flex items-center justify-center gap-2 py-20 text-sm text-muted-foreground">
          <Loader2 className="size-5 animate-spin" aria-hidden />
          Loading template…
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
          <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-sm font-semibold text-foreground">Editor</h2>
            <FrmTemplateFieldBuilder draft={draft} setDraft={setDraft} />
          </div>
          <div className="lg:sticky lg:top-4">
            <FrmTemplateLivePreview draft={draft} setDraft={setDraft} />
          </div>
        </div>
      )}
    </div>
  );
}

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  ChevronRight,
  ChevronsUpDown,
  Download,
  FileBarChart,
  FileClock,
  FileSpreadsheet,
  FileText,
} from "lucide-react";
import axios from "axios";
import { useDebounce } from "@repo/hooks";
import { useAnalyticsFilters } from "../components/AnalyticsShell";
import { useBookAnalyticsDashboard } from "../shared/queries/use-book-analytics-dashboard";
import type { AnalyticsReportTemplate } from "../shared/types/book-analytics-api.types";
import { bookAnalyticsService } from "../shared/services/book-analytics.service";
import {
  Button,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  Input,
  Label,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  cn,
} from "@repo/ui";
import { getAccessToken } from "@repo/auth-shared";
import { appEnv } from "@repo/config/public-env";

const ICONS = [FileBarChart, FileText, FileSpreadsheet, FileClock];
const ENABLED_REPORT_TEMPLATE_IDS = new Set([
  "maintenance-summary",
  "booking-history",
]);

type ProjectOption = {
  id: number;
  name: string;
};

type ApiEnvelope<T> = {
  data: T;
};

function normalizeProjectOptions(raw: unknown): ProjectOption[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((row) => {
      if (!row || typeof row !== "object") return null;
      const source = row as Record<string, unknown>;
      const id = Number(source.id ?? source.projectId);
      if (!Number.isFinite(id) || id <= 0) return null;
      const rawName = source.name ?? source.projectName;
      const name =
        typeof rawName === "string" && rawName.trim().length > 0
          ? rawName.trim()
          : `Project #${id}`;
      return { id, name } satisfies ProjectOption;
    })
    .filter((x): x is ProjectOption => x != null)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function ReportsPage() {
  const filters = useAnalyticsFilters();
  const { data, isLoading, error } = useBookAnalyticsDashboard(
    filters.startDate,
    filters.endDate,
    filters.compareMode,
  );
  const reportTemplates = data?.reports.templates ?? [];
  const visibleTemplates = reportTemplates.filter((template) =>
    ENABLED_REPORT_TEMPLATE_IDS.has(template.id),
  );
  const recentReports = data?.reports.recentReports ?? [];
  const [selectedTemplate, setSelectedTemplate] =
    useState<AnalyticsReportTemplate | null>(null);
  const [format, setFormat] = useState<"PDF" | "EXCEL">("PDF");
  const [projectOptions, setProjectOptions] = useState<ProjectOption[]>([]);
  const [projectLoading, setProjectLoading] = useState(false);
  const [projectError, setProjectError] = useState<string | null>(null);
  const [projectSelectOpen, setProjectSelectOpen] = useState(false);
  const [projectSearch, setProjectSearch] = useState("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("ALL");
  const [reportStartDate, setReportStartDate] = useState(filters.startDate);
  const [reportEndDate, setReportEndDate] = useState(filters.endDate);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const debouncedProjectSearch = useDebounce(projectSearch.trim(), 320);

  useEffect(() => {
    if (!selectedTemplate) return;
    let active = true;
    setProjectLoading(true);
    setProjectError(null);
    const token = getAccessToken();
    const searchName = debouncedProjectSearch || undefined;
    void axios
      .post<unknown>(
        `${appEnv.prtyApiOrigin}/api/v1/prty/projects/pageable`,
        {
          pageNumber: 1,
          pageSize: 30,
          sortBy: "name",
          sortOrder: "ASC",
          filter: { name: searchName },
        },
        {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        },
      )
      .then((res) => {
        if (!active) return;
        const payload = (res.data ?? {}) as Record<string, unknown>;
        const firstLayer = payload.data;
        const rawRows = Array.isArray(firstLayer)
          ? firstLayer
          : firstLayer && typeof firstLayer === "object"
            ? Array.isArray((firstLayer as Record<string, unknown>).data)
              ? ((firstLayer as Record<string, unknown>).data as unknown[])
              : []
            : [];
        setProjectOptions(normalizeProjectOptions(rawRows));
      })
      .catch(() => {
        if (!active) return;
        setProjectError("Could not load projects");
        setProjectOptions([]);
      })
      .finally(() => {
        if (!active) return;
        setProjectLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedTemplate, debouncedProjectSearch]);

  useEffect(() => {
    if (!selectedTemplate) return;
    setReportStartDate(filters.startDate);
    setReportEndDate(filters.endDate);
    setGenerateError(null);
  }, [selectedTemplate, filters.startDate, filters.endDate]);

  useEffect(() => {
    if (selectedTemplate) return;
    setProjectSearch("");
  }, [selectedTemplate]);

  const selectedProjectLabel = useMemo(() => {
    if (selectedProjectId === "ALL") return "All projects";
    const hit = projectOptions.find((p) => String(p.id) === selectedProjectId);
    return hit?.name ?? `Project #${selectedProjectId}`;
  }, [projectOptions, selectedProjectId]);

  async function handleGenerateReport() {
    if (!selectedTemplate) return;
    if (
      selectedTemplate.id !== "booking-history" &&
      selectedTemplate.id !== "maintenance-summary"
    ) {
      setGenerateError("This report template is not supported.");
      return;
    }
    try {
      setIsGenerating(true);
      setGenerateError(null);
      const projectId =
        selectedProjectId === "ALL" ? undefined : Number(selectedProjectId);
      const { blob, fileName } = await bookAnalyticsService.exportReport(
        selectedTemplate.id,
        format,
        {
          startDate: reportStartDate,
          endDate: reportEndDate,
          projectId: Number.isFinite(projectId) ? projectId : undefined,
        },
      );
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = fileName;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setSelectedTemplate(null);
    } catch (error: unknown) {
      setGenerateError(
        error instanceof Error ? error.message : "Failed to generate report",
      );
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <div className="space-y-4 pb-8">
      <div>
        <h2 className="text-xl font-semibold text-stone-900">Reports</h2>
        <p className="mt-0.5 text-sm text-stone-500">
          Generate and download formatted reports
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {visibleTemplates.map((template, index) => {
          const Icon = ICONS[index % ICONS.length];
          return (
            <button
              key={template.id}
              onClick={() => setSelectedTemplate(template)}
              className="group rounded-xl border border-stone-200 bg-white p-5 text-left transition-all hover:border-[#E7AE59]/40 hover:shadow-sm"
            >
              <div className="flex size-10 items-center justify-center rounded-lg bg-[#FDF6EB]">
                <Icon className="size-5 text-[#8B6520]" />
              </div>
              <h3 className="mt-3 text-sm font-semibold text-stone-900">
                {template.name}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs text-stone-500">
                {template.description}
              </p>
              <div className="mt-3 flex items-center gap-1 text-xs font-medium text-[#E7AE59] group-hover:underline">
                Generate report
                <ChevronRight className="size-3" />
              </div>
            </button>
          );
        })}
      </div>
      {isLoading ? (
        <p className="text-xs text-stone-500">Loading analytics...</p>
      ) : null}
      {error ? <p className="text-xs text-red-600">{error}</p> : null}

      <Dialog
        open={Boolean(selectedTemplate)}
        onOpenChange={(open) => !open && setSelectedTemplate(null)}
      >
        <DialogPortal>
          <DialogOverlay className="bg-stone-900/40 backdrop-blur-sm" />
          <DialogContent className="w-[min(92vw,480px)] max-w-[480px]">
            <DialogHeader>
              <DialogTitle>{selectedTemplate?.name ?? "Report"}</DialogTitle>
            </DialogHeader>

            <div className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs">Date range</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    type="date"
                    value={reportStartDate}
                    onChange={(event) => setReportStartDate(event.target.value)}
                  />
                  <Input
                    type="date"
                    value={reportEndDate}
                    onChange={(event) => setReportEndDate(event.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Project</Label>
                <Popover
                  open={projectSelectOpen}
                  onOpenChange={setProjectSelectOpen}
                >
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className="flex h-9 w-full items-center justify-between rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background"
                    >
                      <span className="truncate">{selectedProjectLabel}</span>
                      <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-[--radix-popover-trigger-width] p-0">
                    <Command>
                      <CommandInput
                        placeholder="Search by project name..."
                        value={projectSearch}
                        onValueChange={setProjectSearch}
                      />
                      <CommandList>
                        <CommandEmpty>No project found.</CommandEmpty>
                        <CommandGroup>
                          <CommandItem
                            value="all projects"
                            onSelect={() => {
                              setSelectedProjectId("ALL");
                              setProjectSelectOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 size-4",
                                selectedProjectId === "ALL" ? "opacity-100" : "opacity-0",
                              )}
                            />
                            All projects
                          </CommandItem>
                          {projectOptions.map((project) => (
                            <CommandItem
                              key={project.id}
                              value={`${project.name} ${project.id}`}
                              onSelect={() => {
                                setSelectedProjectId(String(project.id));
                                setProjectSelectOpen(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 size-4",
                                  selectedProjectId === String(project.id)
                                    ? "opacity-100"
                                    : "opacity-0",
                                )}
                              />
                              {project.name}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
                {projectLoading ? (
                  <p className="text-[10px] text-stone-400">Loading projects…</p>
                ) : null}
                {projectError ? (
                  <p className="text-[10px] text-red-600">{projectError}</p>
                ) : null}
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Format</Label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setFormat("PDF")}
                    className={cn(
                      "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm",
                      format === "PDF"
                        ? "border-[#E7AE59] bg-[#FDF6EB]"
                        : "border-stone-200",
                    )}
                  >
                    <FileText className="size-4" />
                    PDF
                  </button>
                  <button
                    onClick={() => setFormat("EXCEL")}
                    className={cn(
                      "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm",
                      format === "EXCEL"
                        ? "border-[#E7AE59] bg-[#FDF6EB]"
                        : "border-stone-200",
                    )}
                  >
                    <FileSpreadsheet className="size-4" />
                    Excel
                  </button>
                </div>
              </div>
              {generateError ? (
                <p className="text-xs text-red-600">{generateError}</p>
              ) : null}

            </div>

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setSelectedTemplate(null)}
                disabled={isGenerating}
              >
                Cancel
              </Button>
              <Button
                className="bg-[#E7AE59] text-white hover:bg-[#D49A42]"
                onClick={() => void handleGenerateReport()}
                disabled={isGenerating}
              >
                <Download className="mr-1.5 size-3.5" />
                {isGenerating ? "Generating..." : "Generate report"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </DialogPortal>
      </Dialog>
    </div>
  );
}

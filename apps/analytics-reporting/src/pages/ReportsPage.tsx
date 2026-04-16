import { useState } from "react";
import {
  ChevronRight,
  Download,
  FileBarChart,
  FileClock,
  FileSpreadsheet,
  FileText,
} from "lucide-react";
import { useAnalyticsFilters } from "../components/AnalyticsShell";
import { useBookAnalyticsDashboard } from "../shared/queries/use-book-analytics-dashboard";
import type { AnalyticsReportTemplate } from "../shared/types/book-analytics-api.types";
import {
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  cn,
} from "@repo/ui";

const ICONS = [FileBarChart, FileText, FileSpreadsheet, FileClock];

export function ReportsPage() {
  const filters = useAnalyticsFilters();
  const { data, isLoading, error } = useBookAnalyticsDashboard(
    filters.startDate,
    filters.endDate,
    filters.compareMode,
  );
  const reportTemplates = data?.reports.templates ?? [];
  const recentReports = data?.reports.recentReports ?? [];
  const [selectedTemplate, setSelectedTemplate] = useState<AnalyticsReportTemplate | null>(null);
  const [format, setFormat] = useState<"PDF" | "EXCEL">("PDF");

  return (
    <div className="space-y-4 pb-8">
      <div>
        <h2 className="text-xl font-semibold text-stone-900">Reports</h2>
        <p className="mt-0.5 text-sm text-stone-500">Generate and download formatted reports</p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {reportTemplates.map((template, index) => {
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
              <h3 className="mt-3 text-sm font-semibold text-stone-900">{template.name}</h3>
              <p className="mt-1 line-clamp-2 text-xs text-stone-500">{template.description}</p>
              <div className="mt-3 flex items-center gap-1 text-xs font-medium text-[#E7AE59] group-hover:underline">
                Generate report
                <ChevronRight className="size-3" />
              </div>
            </button>
          );
        })}
      </div>
      {isLoading ? <p className="text-xs text-stone-500">Loading analytics...</p> : null}
      {error ? <p className="text-xs text-red-600">{error}</p> : null}

      <div className="rounded-xl border border-stone-200 bg-white p-5">
        <h3 className="text-sm font-semibold text-stone-900">Recent reports</h3>
        <div className="mt-3 divide-y divide-stone-100">
          {recentReports.map((row) => (
            <div key={row.name} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <div>
                <p className="font-medium text-stone-800">{row.name}</p>
                <p className="text-xs text-stone-500">
                  {row.generatedBy} · {row.generatedAt}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm">
                  Download
                </Button>
                <Button size="sm" className="bg-[#E7AE59] text-white hover:bg-[#D49A42]">
                  Re-generate
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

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
                <Input type="date" defaultValue="2026-01-01" />
                <Input type="date" defaultValue="2026-03-31" />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Project</Label>
              <Select defaultValue="ALL">
                <SelectTrigger>
                  <SelectValue placeholder="All projects" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All projects</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label className="text-xs">Format</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setFormat("PDF")}
                  className={cn(
                    "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm",
                    format === "PDF" ? "border-[#E7AE59] bg-[#FDF6EB]" : "border-stone-200",
                  )}
                >
                  <FileText className="size-4" />
                  PDF
                </button>
                <button
                  onClick={() => setFormat("EXCEL")}
                  className={cn(
                    "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm",
                    format === "EXCEL" ? "border-[#E7AE59] bg-[#FDF6EB]" : "border-stone-200",
                  )}
                >
                  <FileSpreadsheet className="size-4" />
                  Excel
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Checkbox id="includeCharts" />
              <Label htmlFor="includeCharts" className="text-xs">
                Include charts and visualizations
              </Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedTemplate(null)}>
              Cancel
            </Button>
            <Button className="bg-[#E7AE59] text-white hover:bg-[#D49A42]">
              <Download className="mr-1.5 size-3.5" />
              Generate report
            </Button>
          </DialogFooter>
          </DialogContent>
        </DialogPortal>
      </Dialog>
    </div>
  );
}

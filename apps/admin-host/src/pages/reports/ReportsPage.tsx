import { useState } from "react";
import { Link } from "react-router-dom";
import { Input } from "@repo/ui";
import { PageHeader } from "@/components/shell/PageHeader";

const REPORTS = [
  {
    name: "Summary Receipt Report",
    type: "PDF",
    category: "Billing",
    to: "/reports/summary-receipt",
  },
];

export function ReportsPage() {
  const [search, setSearch] = useState("");
  const term = search.trim().toLowerCase();
  const reports = REPORTS.filter((report) =>
    [report.name, report.type, report.category].some((value) =>
      value.toLowerCase().includes(term),
    ),
  );

  return (
    <div className="space-y-6">
      <PageHeader title="All reports" description="Choose a report to run." />
      <Input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search by name, type or category"
        aria-label="Search reports"
        className="max-w-sm bg-white"
      />
      <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-stone-50 text-left text-stone-600">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Name</th>
              <th scope="col" className="px-4 py-3 font-medium">Type</th>
              <th scope="col" className="px-4 py-3 font-medium">Category</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((report) => (
              <tr key={report.to} className="border-t border-stone-200 hover:bg-stone-50">
                <td className="px-4 py-3">
                  <Link
                    to={report.to}
                    className="font-medium text-primary underline-offset-2 hover:underline"
                  >
                    {report.name}
                  </Link>
                </td>
                <td className="px-4 py-3 text-stone-600">{report.type}</td>
                <td className="px-4 py-3 text-stone-600">{report.category}</td>
              </tr>
            ))}
            {reports.length === 0 ? (
              <tr className="border-t border-stone-200">
                <td colSpan={3} className="px-4 py-8 text-center text-stone-500">
                  No reports match “{search.trim()}”.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

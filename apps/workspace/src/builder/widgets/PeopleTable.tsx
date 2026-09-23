import { useMemo, useState } from "react";
import type { PeopleTableData, PersonStatus } from "../mock/mockData";
import { WidgetLabel } from "./WidgetLabel";

// Mirrors the real CustomerStatusDto enum (tenant-management's tnnt-api.types.ts:12).
const STATUS_COLOR: Record<PersonStatus, string> = {
  Active: "#0ca30c",
  Inactive: "#78716c",
  Blacklisted: "#d03b3b",
};

const ALL_STATUSES: PersonStatus[] = ["Active", "Inactive", "Blacklisted"];

export default function PeopleTable({ label, data }: { label: string; data: PeopleTableData }) {
  const [statusFilter, setStatusFilter] = useState<"all" | PersonStatus>("all");

  const people = data.people ?? [];
  const statusesPresent = useMemo(() => ALL_STATUSES.filter((s) => people.some((row) => row.status === s)), [people]);
  const filteredPeople = statusFilter === "all" ? people : people.filter((row) => row.status === statusFilter);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-1.5 flex shrink-0 items-center justify-between gap-2">
        <WidgetLabel>{label}</WidgetLabel>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "all" | PersonStatus)}
          className="h-6 shrink-0 cursor-pointer rounded-md border border-border bg-card px-1 text-[10px] text-foreground"
          aria-label="Filter by status"
        >
          <option value="all">All statuses</option>
          {statusesPresent.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full border-collapse text-[11px]">
          <thead>
            <tr>
              {["Name", "Role", "Email", "Status"].map((col) => (
                <th
                  key={col}
                  className="border-b border-border px-1.5 py-1 text-left whitespace-nowrap text-muted-foreground"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filteredPeople.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-1.5 py-4 text-center text-muted-foreground">
                  No people match this filter.
                </td>
              </tr>
            ) : (
              filteredPeople.map((row) => (
                <tr key={row.email}>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap">
                    <div className="font-medium text-foreground">{row.name}</div>
                    <div className="text-[10px] text-muted-foreground">Joined {row.joined}</div>
                  </td>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap text-muted-foreground">
                    {row.role}
                  </td>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap">{row.email}</td>
                  <td className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap">
                    <span
                      className="rounded-full px-1.5 py-0.5 text-[10px] font-medium"
                      style={{ background: `${STATUS_COLOR[row.status]}22`, color: STATUS_COLOR[row.status] }}
                    >
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

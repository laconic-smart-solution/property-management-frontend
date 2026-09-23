import { Fragment } from "react";
import type { TableData } from "../mock/mockData";
import { WidgetLabel } from "./WidgetLabel";

export default function DataTable({ label, data }: { label: string; data: TableData }) {
  const columns = data.columns ?? [];
  const groups = data.groups ?? [];

  return (
    <div className="flex h-full flex-col">
      <WidgetLabel>{label}</WidgetLabel>
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full border-collapse text-[11px]">
          <thead>
            <tr>
              {columns.map((col) => (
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
            {groups.map((group) => (
              <Fragment key={group.label}>
                <tr>
                  <td colSpan={columns.length} className="bg-muted px-1.5 py-1 font-semibold text-muted-foreground">
                    {group.label}
                  </td>
                </tr>
                {group.rows.map((row, i) => (
                  <tr key={`${group.label}-${i}`}>
                    {row.map((cell, j) => (
                      <td key={j} className="border-b border-border/60 px-1.5 py-1 whitespace-nowrap">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

import { Fragment } from "react";

export default function DataTable({ label, data }) {
  const columns = data.columns ?? [];
  const groups = data.groups ?? [];

  return (
    <div className="widget-datatable">
      <div className="label">{label}</div>
      <div className="datatable-scroll">
        <table>
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col}>{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {groups.map((group) => (
              <Fragment key={group.label}>
                <tr className="datatable-group-row">
                  <td colSpan={columns.length}>{group.label}</td>
                </tr>
                {group.rows.map((row, i) => (
                  <tr key={`${group.label}-${i}`}>
                    {row.map((cell, j) => (
                      <td key={j}>{cell}</td>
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

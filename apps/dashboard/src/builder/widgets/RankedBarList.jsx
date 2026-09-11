export default function RankedBarList({ label, data }) {
  const rows = Array.isArray(data) ? data : [];
  const max = Math.max(1, ...rows.map((r) => r.pct));

  return (
    <div className="widget-rankedlist">
      <div className="label">{label}</div>
      <div className="rankedlist-rows">
        {rows.map((row) => (
          <div key={row.label} className="rankedlist-row">
            <div className="rankedlist-row-head">
              <span>{row.label}</span>
              <span>{row.pct}%</span>
            </div>
            <div className="rankedlist-track">
              <div className="rankedlist-fill" style={{ width: `${(row.pct / max) * 100}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

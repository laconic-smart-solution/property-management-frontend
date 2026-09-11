function cellColor(value) {
  // 0-100 intensity -> stone-to-green ramp, matching the occupancy-rate theme.
  const clamped = Math.max(0, Math.min(100, value));
  const lightness = 92 - (clamped / 100) * 52;
  return `hsl(142, 45%, ${lightness}%)`;
}

export default function HeatmapWidget({ label, data }) {
  const rows = data.rows ?? [];
  const cols = data.cols ?? [];
  const values = data.values ?? [];

  return (
    <div className="widget-heatmap">
      <div className="label">{label}</div>
      <div className="heatmap-table">
        <div className="heatmap-row heatmap-header">
          <div className="heatmap-corner" />
          {cols.map((col) => (
            <div key={col} className="heatmap-col-label">{col}</div>
          ))}
        </div>
        {rows.map((row, i) => (
          <div key={row} className="heatmap-row">
            <div className="heatmap-row-label">{row}</div>
            {(values[i] ?? []).map((value, j) => (
              <div key={j} className="heatmap-cell" style={{ background: cellColor(value) }} title={`${value}%`}>
                {value}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

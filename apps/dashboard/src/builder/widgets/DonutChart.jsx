const FALLBACK_COLORS = ["#3f6fb4", "#b4832a", "#3f8f5f", "#b04b34", "#7a5cb0"];

export default function DonutChart({ label, data }) {
  const slices = Array.isArray(data) ? data : [];
  let cursor = 0;
  const stops = slices.map((slice, i) => {
    const color = slice.color ?? FALLBACK_COLORS[i % FALLBACK_COLORS.length];
    const from = cursor;
    cursor += slice.pct;
    return `${color} ${from}% ${cursor}%`;
  });
  const gradient = stops.length > 0 ? `conic-gradient(${stops.join(", ")})` : "#e7e5e4";

  return (
    <div className="widget-donut">
      <div className="label">{label}</div>
      <div className="donut-body">
        <div className="donut-ring" style={{ background: gradient }}>
          <div className="donut-hole" />
        </div>
        <div className="donut-legend">
          {slices.map((slice, i) => (
            <div key={slice.label} className="donut-legend-row">
              <span
                className="donut-legend-swatch"
                style={{ background: slice.color ?? FALLBACK_COLORS[i % FALLBACK_COLORS.length] }}
              />
              <span className="donut-legend-label">{slice.label}</span>
              <span className="donut-legend-pct">{slice.pct}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

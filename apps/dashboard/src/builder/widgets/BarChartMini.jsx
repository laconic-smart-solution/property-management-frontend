export default function BarChartMini({ label, data }) {
  const values = data.values ?? [];
  const labels = data.labels ?? [];
  const max = Math.max(1, ...values);

  return (
    <div className="widget-barchart">
      <div className="label">{label}</div>
      <div className="barchart-bars">
        {values.map((v, i) => (
          <div key={i} className="barchart-col">
            <div className="barchart-bar" style={{ height: `${(v / max) * 100}%` }} title={String(v)} />
            <div className="barchart-tick">{labels[i]}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

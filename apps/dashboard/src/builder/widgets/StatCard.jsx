export default function StatCard({ label, data }) {
  const toneColor = data.tone === "bad" ? "#B04B34" : data.tone === "warn" ? "#B4832A" : "inherit";
  return (
    <div className="widget-statcard">
      <div className="label">{label}</div>
      <div className="value" style={{ color: toneColor }}>{data.value}</div>
    </div>
  );
}

export default function Gauge({ label, data }) {
  const value = Math.max(0, Math.min(100, Number(data.value) || 0));
  const gradient = `conic-gradient(#3f8f5f ${value}%, #e7e5e4 ${value}% 100%)`;

  return (
    <div className="widget-gauge">
      <div className="label">{label}</div>
      <div className="gauge-ring" style={{ background: gradient }}>
        <div className="gauge-hole">
          <span className="gauge-value">{value}%</span>
        </div>
      </div>
    </div>
  );
}

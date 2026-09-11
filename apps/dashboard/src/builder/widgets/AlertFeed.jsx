export default function AlertFeed({ label, data }) {
  const items = data.items ?? [];

  return (
    <div className="widget-alertfeed">
      <div className="label">{label}</div>
      <ul className="alertfeed-rows">
        {items.map((item, i) => (
          <li key={i} className={`alertfeed-row alertfeed-${item.severity ?? "info"}`}>
            <span className="alertfeed-dot" />
            <div className="alertfeed-body">
              <div className="alertfeed-message">{item.message}</div>
              <div className="alertfeed-time">{item.time}</div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

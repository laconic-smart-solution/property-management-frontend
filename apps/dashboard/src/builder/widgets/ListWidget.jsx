export default function ListWidget({ label, data }) {
  const items = data.items ?? [];

  return (
    <div className="widget-list">
      <div className="label">{label}</div>
      <ul className="list-rows">
        {items.map((item, i) => (
          <li key={i} className="list-row">
            <div className="list-row-title">{item.title}</div>
            <div className="list-row-subtitle">{item.subtitle}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}

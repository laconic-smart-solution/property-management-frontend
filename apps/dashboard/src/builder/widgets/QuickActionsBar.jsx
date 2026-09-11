export default function QuickActionsBar({ label, data }) {
  const actions = data.actions ?? [];

  return (
    <div className="widget-quickactions">
      <div className="label">{label}</div>
      <div className="quickactions-row">
        {actions.map((action) => (
          // Mock stage — no real navigation/mutation wired up yet.
          <button key={action.label} type="button" className="quickactions-btn" onClick={() => console.log(`Quick action: ${action.label}`)}>
            {action.label}
          </button>
        ))}
      </div>
    </div>
  );
}

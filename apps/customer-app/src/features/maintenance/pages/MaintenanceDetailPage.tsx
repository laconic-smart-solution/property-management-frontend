import { useParams } from "react-router-dom";

export function MaintenanceDetailPage() {
  const { requestId } = useParams();

  return (
    <div className="space-y-6">
      <div>
        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-900">
          In progress
        </span>
        <p className="mt-2 font-mono text-lg font-semibold">#{requestId}</p>
      </div>
      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="text-sm font-semibold">Details</h2>
        <p className="mt-2 text-sm">Air conditioning not working in hot desk zone.</p>
      </section>
      <section>
        <h2 className="mb-2 text-sm font-semibold">Activity</h2>
        <ul className="space-y-4 border-l-2 border-border pl-4">
          <li>
            <p className="text-sm font-medium">Technician assigned</p>
            <p className="text-xs text-muted-foreground">7 Apr 2026, 10:00 AM</p>
          </li>
          <li>
            <p className="text-sm font-medium">Submitted</p>
            <p className="text-xs text-muted-foreground">6 Apr 2026, 2:30 PM</p>
          </li>
        </ul>
      </section>
    </div>
  );
}

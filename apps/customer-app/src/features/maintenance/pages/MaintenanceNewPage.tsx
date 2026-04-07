import { Link } from "react-router-dom";
import { Button } from "@repo/ui";

const categories = ["Electrical", "Plumbing", "HVAC", "Furniture", "Cleaning", "IT/Network", "Other"] as const;

export function MaintenanceNewPage() {
  return (
    <div className="mx-auto max-w-lg space-y-6">
      <section className="space-y-3 rounded-2xl border border-border bg-card p-4">
        <h2 className="text-sm font-semibold">Location</h2>
        <select className="w-full rounded-lg border border-border px-3 py-2 text-sm">
          <option>Siam Square Hub</option>
        </select>
        <select className="w-full rounded-lg border border-border px-3 py-2 text-sm">
          <option>Building A</option>
        </select>
        <select className="w-full rounded-lg border border-border px-3 py-2 text-sm">
          <option>Floor 3</option>
        </select>
      </section>
      <section className="space-y-3 rounded-2xl border border-border bg-card p-4">
        <h2 className="text-sm font-semibold">Issue</h2>
        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              className="rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium"
            >
              {c}
            </button>
          ))}
        </div>
        <input
          placeholder="Title"
          className="w-full rounded-lg border border-border px-3 py-2 text-sm"
        />
        <textarea
          placeholder="Describe the issue"
          rows={4}
          className="w-full rounded-lg border border-border px-3 py-2 text-sm"
        />
        <div className="flex h-24 items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
          Attach photos (placeholder)
        </div>
      </section>
      <Button asChild className="w-full">
        <Link to="/maintenance/mr-24">Submit request</Link>
      </Button>
    </div>
  );
}

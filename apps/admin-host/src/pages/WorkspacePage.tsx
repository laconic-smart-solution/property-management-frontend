import { PageHeader } from "@/components/shell/PageHeader";

export function WorkspacePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: "My workspace" }]}
        title="My workspace"
        description="Overview of your workspace operations. Connect data sources to populate this view."
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {["Occupancy", "Bookings today", "Open tickets"].map((title) => (
          <div
            key={title}
            className="rounded-lg border border-stone-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm font-medium text-stone-500">{title}</p>
            <p className="mt-2 text-3xl font-semibold text-stone-900">—</p>
            <p className="mt-2 text-xs text-stone-400">Mock metric placeholder</p>
          </div>
        ))}
      </div>
    </div>
  );
}

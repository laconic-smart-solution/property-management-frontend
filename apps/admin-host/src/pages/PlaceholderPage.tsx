import { PageHeader } from "@/components/shell/PageHeader";

export function PlaceholderPage({
  title,
  description = "This module is not wired up yet. Use Property Management to explore the first micro-frontend.",
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="space-y-6">
      <PageHeader breadcrumbs={[{ label: title }]} title={title} description={description} />
      <div className="rounded-lg border border-dashed border-stone-200 bg-white p-10 text-center text-stone-500">
        <p className="text-sm">No data to show — frontend shell only.</p>
      </div>
    </div>
  );
}

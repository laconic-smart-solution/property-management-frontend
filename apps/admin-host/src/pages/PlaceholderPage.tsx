import { EmptyState } from "@repo/ui";
import { LayoutTemplate } from "lucide-react";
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
      <EmptyState
        icon={LayoutTemplate}
        title="Module not connected"
        description="No data to show yet — this area is a shell placeholder."
      />
    </div>
  );
}

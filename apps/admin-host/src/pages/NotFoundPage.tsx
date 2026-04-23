import { Link } from "react-router-dom";
import { Button, EmptyState } from "@repo/ui";
import { FileQuestion } from "lucide-react";
import { PageHeader } from "@/components/shell/PageHeader";

export function NotFoundPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: "Not found" }]}
        title="404 — Page not found"
        description="This URL does not match any screen in the admin shell."
      />
      <EmptyState
        icon={FileQuestion}
        title="Nothing here"
        description="Use the sidebar to open a module, or return to analytics."
      />
      <Button asChild>
        <Link to="/analytics">Go to analytics</Link>
      </Button>
    </div>
  );
}

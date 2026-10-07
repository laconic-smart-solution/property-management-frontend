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
        description="Use Modules in the top bar to open a module, or return home."
      />
      <Button asChild>
        <Link to="/home">Go to home</Link>
      </Button>
    </div>
  );
}

import { Link } from "react-router-dom";
import { Button, EmptyState } from "@repo/ui";
import { FileQuestion } from "lucide-react";

import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";

export function NotFoundPage() {
  const { orgHref } = useCustomerOrganization();
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center px-4 py-16">
      <EmptyState
        icon={FileQuestion}
        title="Page not found"
        description="This address is not part of the tenant app. Check the URL or go back to home."
      />
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Button asChild>
          <Link to={orgHref("")}>Home</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link to={orgHref("explore/units")}>Browse spaces</Link>
        </Button>
      </div>
    </div>
  );
}

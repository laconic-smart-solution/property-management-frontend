import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@repo/ui";
import {
  ALL_CUSTOMERS_VALUE,
  WORKSPACE_CUSTOMERS_MOCK,
} from "@workspace/shared/lib/workspace-customers.mock";

export function WorkspaceCustomerFilter({
  value,
  onChange,
}: {
  value: string;
  onChange: (customerId: string) => void;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="h-9 w-[220px]">
        <SelectValue placeholder="All customers" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL_CUSTOMERS_VALUE}>All customers</SelectItem>
        {WORKSPACE_CUSTOMERS_MOCK.map((customer) => (
          <SelectItem key={customer.id} value={customer.id}>
            {customer.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

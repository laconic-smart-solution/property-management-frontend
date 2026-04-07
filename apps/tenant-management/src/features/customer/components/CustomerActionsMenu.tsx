import { Button } from "@repo/ui";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui";
import { Eye, MoreHorizontal, PowerOff } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { TnntCustomerDto } from "@tenant-management/shared/types/tnnt-api.types";

type Props = {
  customer: TnntCustomerDto;
  onRequestDisable: (c: TnntCustomerDto) => void;
};

export function CustomerActionsMenu({ customer, onRequestDisable }: Props) {
  const navigate = useNavigate();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Tenant actions"
        >
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        <DropdownMenuItem onClick={() => void navigate(`/tenants/${String(customer.id)}`)}>
          <Eye className="size-4" />
          View Detail
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={() => onRequestDisable(customer)}
        >
          <PowerOff className="size-4" />
          Disable
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

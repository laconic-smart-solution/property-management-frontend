import { Button } from "@repo/ui";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui";
import { Eye, MoreHorizontal, PowerOff, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { TnntCustomerDto } from "@tenant-management/shared/types/tnnt-api.types";

type Props = {
  customer: TnntCustomerDto;
  onRequestDisable: (c: TnntCustomerDto) => void;
  onRequestVerifyOtp: (c: TnntCustomerDto) => void;
};

export function CustomerActionsMenu({
  customer,
  onRequestDisable,
  onRequestVerifyOtp,
}: Props) {
  const navigate = useNavigate();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="User actions"
        >
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem onClick={() => void navigate(`/tenants/${String(customer.id)}`)}>
          <Eye className="size-4" />
          View Detail
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onRequestVerifyOtp(customer)}>
          <ShieldCheck className="size-4" />
          Mark OTP verified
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

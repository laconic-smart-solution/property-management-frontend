import { RequirePermission } from "@repo/admin-access";
import { Button } from "@repo/ui";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui";
import {
  Eye,
  Mail,
  MoreHorizontal,
  Pencil,
  ShieldCheck,
  Trash2,
  UserCog,
} from "lucide-react";
import { Link } from "react-router-dom";
import type { TnntCustomerDto } from "@tenant-management/shared/types/tnnt-api.types";

type Props = {
  customer: TnntCustomerDto;
  onRequestCredentials: (c: TnntCustomerDto) => void;
  onRequestChangeRole: (c: TnntCustomerDto) => void;
  onRequestVerifyOtp: (c: TnntCustomerDto) => void;
  onRequestEdit: (c: TnntCustomerDto) => void;
  onRequestDelete: (c: TnntCustomerDto) => void;
};

export function CustomerActionsMenu({
  customer,
  onRequestCredentials,
  onRequestChangeRole,
  onRequestVerifyOtp,
  onRequestEdit,
  onRequestDelete,
}: Props) {
  const detailPath =
    customer.id != null ? `/tenants/${String(customer.id)}` : null;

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
      <DropdownMenuContent align="end" className="w-56">
        {detailPath ? (
          <DropdownMenuItem asChild>
            <Link to={detailPath}>
              <Eye className="size-4" />
              View details
            </Link>
          </DropdownMenuItem>
        ) : null}
        <RequirePermission code="tenants.customer.update">
          {detailPath ? <DropdownMenuSeparator /> : null}
          <DropdownMenuItem onClick={() => onRequestCredentials(customer)}>
            <Mail className="size-4" />
            Change email &amp; username
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onRequestChangeRole(customer)}>
            <UserCog className="size-4" />
            Change role
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onRequestVerifyOtp(customer)}>
            <ShieldCheck className="size-4" />
            Mark OTP verified
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onRequestEdit(customer)}>
            <Pencil className="size-4" />
            Edit
          </DropdownMenuItem>
        </RequirePermission>
        <RequirePermission code="tenants.customer.delete">
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onClick={() => onRequestDelete(customer)}
          >
            <Trash2 className="size-4" />
            Delete
          </DropdownMenuItem>
        </RequirePermission>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

import { usePermissionAuthorization } from "@repo/admin-access";
import { Button } from "@repo/ui";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui";
import { Eye, MoreHorizontal, Pencil, RefreshCw, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { PRTY_PERM } from "@property-management/lib/prty-permission-codes";
import type { PrtyUnitDto } from "@property-management/shared/types/prty-api.types";

type Props = {
  unit: PrtyUnitDto;
  toUnitDetail?: string;
  onEdit: (u: PrtyUnitDto) => void;
  onRequestDelete: (u: PrtyUnitDto) => void;
  onChangeStatus: (u: PrtyUnitDto) => void;
};

export function UnitActionsMenu({
  unit,
  toUnitDetail,
  onEdit,
  onRequestDelete,
  onChangeStatus,
}: Props) {
  const { hasPermission } = usePermissionAuthorization();
  const showEdit = hasPermission(PRTY_PERM.unitUpdate);
  const showStatus = hasPermission(PRTY_PERM.unitToggleStatus);
  const showDelete = hasPermission(PRTY_PERM.unitDelete);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" size="icon" aria-label="Unit actions">
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {toUnitDetail ? (
          <DropdownMenuItem asChild>
            <Link to={toUnitDetail}>
              <Eye className="size-4" />
              View
            </Link>
          </DropdownMenuItem>
        ) : null}
        {showEdit ? (
          <DropdownMenuItem onClick={() => onEdit(unit)}>
            <Pencil className="size-4" />
            Edit
          </DropdownMenuItem>
        ) : null}
        {showStatus ? (
          <DropdownMenuItem onSelect={() => onChangeStatus(unit)}>
            <RefreshCw className="size-4" />
            Change status
          </DropdownMenuItem>
        ) : null}
        {(Boolean(toUnitDetail) || showEdit || showStatus) && showDelete ? (
          <DropdownMenuSeparator />
        ) : null}
        {showDelete ? (
          <DropdownMenuItem variant="destructive" onClick={() => onRequestDelete(unit)}>
            <Trash2 className="size-4" />
            Delete
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

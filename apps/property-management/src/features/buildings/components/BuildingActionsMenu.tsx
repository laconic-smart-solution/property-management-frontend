import { usePermissionAuthorization } from "@repo/admin-access";
import { Button } from "@repo/ui";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui";
import { Eye, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { PRTY_PERM } from "@property-management/lib/prty-permission-codes";
import type { PrtyBuildingDto } from "@property-management/shared/types/prty-api.types";

type Props = {
  building: PrtyBuildingDto;
  projectId: number;
  onEdit: (b: PrtyBuildingDto) => void;
  onRequestDelete: (b: PrtyBuildingDto) => void;
};

export function BuildingActionsMenu({
  building,
  projectId,
  onEdit,
  onRequestDelete,
}: Props) {
  const { hasPermission } = usePermissionAuthorization();
  const showEdit = hasPermission(PRTY_PERM.buildingUpdate);
  const showDelete = hasPermission(PRTY_PERM.buildingDelete);

  const bid = building.id;
  const toBuilding =
    bid != null ? `/properties/${String(projectId)}/buildings/${String(bid)}` : "#";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" size="icon" aria-label="Building actions">
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem asChild>
          <Link to={toBuilding}>
            <Eye className="size-4" />
            View
          </Link>
        </DropdownMenuItem>
        {showEdit ? (
          <DropdownMenuItem onClick={() => onEdit(building)}>
            <Pencil className="size-4" />
            Edit
          </DropdownMenuItem>
        ) : null}
        {showEdit && showDelete ? <DropdownMenuSeparator /> : null}
        {showDelete ? (
          <DropdownMenuItem variant="destructive" onClick={() => onRequestDelete(building)}>
            <Trash2 className="size-4" />
            Delete
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

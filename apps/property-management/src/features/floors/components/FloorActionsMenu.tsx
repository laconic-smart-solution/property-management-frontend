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
import type { PrtyFloorDto } from "@property-management/shared/types/prty-api.types";

type Props = {
  floor: PrtyFloorDto;
  projectId: number;
  buildingId: number;
  onEdit: (f: PrtyFloorDto) => void;
  onRequestDelete: (f: PrtyFloorDto) => void;
};

export function FloorActionsMenu({
  floor,
  projectId,
  buildingId,
  onEdit,
  onRequestDelete,
}: Props) {
  const { hasPermission } = usePermissionAuthorization();
  const showEdit = hasPermission(PRTY_PERM.floorUpdate);
  const showDelete = hasPermission(PRTY_PERM.floorDelete);

  const fid = floor.id;
  const toFloor =
    fid != null
      ? `/properties/${String(projectId)}/buildings/${String(buildingId)}/floors/${String(fid)}`
      : "#";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" size="icon" aria-label="Floor actions">
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem asChild>
          <Link to={toFloor}>
            <Eye className="size-4" />
            View
          </Link>
        </DropdownMenuItem>
        {showEdit ? (
          <DropdownMenuItem onClick={() => onEdit(floor)}>
            <Pencil className="size-4" />
            Edit
          </DropdownMenuItem>
        ) : null}
        {showEdit && showDelete ? <DropdownMenuSeparator /> : null}
        {showDelete ? (
          <DropdownMenuItem variant="destructive" onClick={() => onRequestDelete(floor)}>
            <Trash2 className="size-4" />
            Delete
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

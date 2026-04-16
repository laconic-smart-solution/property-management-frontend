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
        <DropdownMenuItem onClick={() => onEdit(floor)}>
          <Pencil className="size-4" />
          Edit
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={() => onRequestDelete(floor)}
        >
          <Trash2 className="size-4" />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

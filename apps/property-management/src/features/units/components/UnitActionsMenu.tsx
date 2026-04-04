import { Button } from "@repo/ui";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui";
import { Ban, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import type { PrtyUnitDto } from "@property-management/shared/types/prty-api.types";

type Props = {
  unit: PrtyUnitDto;
  onEdit: (u: PrtyUnitDto) => void;
  onRequestDelete: (u: PrtyUnitDto) => void;
  onToggleDisable: (u: PrtyUnitDto) => void;
};

export function UnitActionsMenu({
  unit,
  onEdit,
  onRequestDelete,
  onToggleDisable,
}: Props) {
  const disabled = unit.status === "DISABLED";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" size="icon" aria-label="Unit actions">
          <MoreHorizontal className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onClick={() => onEdit(unit)}>
          <Pencil className="size-4" />
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onToggleDisable(unit)}>
          <Ban className="size-4" />
          {disabled ? "Enable" : "Disable"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={() => onRequestDelete(unit)}>
          <Trash2 className="size-4" />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

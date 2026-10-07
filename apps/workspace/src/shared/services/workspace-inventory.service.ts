import type { WorkspaceDateRange } from "@workspace/shared/lib/workspace-date-range";
import type {
  WorkspaceCard,
  WorkspaceChart,
} from "@workspace/shared/types/workspace-api.types";
import { fetchWidgetsCards } from "./widgets-cards.service";

export async function getInventoryCards(range: WorkspaceDateRange): Promise<WorkspaceCard[]> {
  try {
    const rawCards = await fetchWidgetsCards({
      from: range.from,
      to: range.to,
    });
    if (rawCards && rawCards.length > 0) {
      return rawCards
        .filter((rc) => rc.permission.includes("property"))
        .map((rc) => ({
          permission: {
            code: rc.permission,
            name: rc.name,
          },
          count: typeof rc.data?.value === "number" ? rc.data.value : Number(rc.data?.value) || 0,
          format: "count",
          scope: "live",
        }));
    }
  } catch (err) {
    console.warn("Failed to load inventory cards from /api/v1/widgets/cards:", err);
  }
  return [];
}

export async function getInventoryCharts(_range: WorkspaceDateRange): Promise<WorkspaceChart[]> {
  return [];
}

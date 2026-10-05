import type { WorkspaceFilters } from "@workspace/shared/lib/workspace-filters";
import type {
  WorkspaceCard,
  WorkspaceChart,
} from "@workspace/shared/types/workspace-api.types";
import { fetchWidgetsCards } from "./widgets-cards.service";

export async function getWorkspaceCards(
  filters: WorkspaceFilters,
): Promise<WorkspaceCard[]> {
  try {
    const rawCards = await fetchWidgetsCards({
      from: filters.range.from,
      to: filters.range.to,
      customerId: filters.customerId,
    });
    if (rawCards && rawCards.length > 0) {
      return rawCards.map((rc) => ({
        permission: {
          code: rc.permission,
          name: rc.name,
        },
        count:
          typeof rc.data?.value === "number"
            ? rc.data.value
            : Number(String(rc.data?.value ?? "0").replace(/[^0-9.-]+/g, "")) || 0,
        format:
          (typeof rc.data?.value === "string" && rc.data.value.includes("฿")) ||
          rc.data?.format === "currency" ||
          rc.permission?.includes("revenue") ||
          rc.permission?.includes("avgRent")
            ? "currency"
            : "count",
        scope: "live",
      }));
    }
  } catch (err) {
    console.warn("Failed to load cards from /api/v1/widgets/cards:", err);
  }
  return [];
}

export async function getWorkspaceCharts(
  _filters: WorkspaceFilters,
): Promise<WorkspaceChart[]> {
  return [];
}

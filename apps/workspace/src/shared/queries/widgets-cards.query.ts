import { useQuery } from "@tanstack/react-query";
import {
  fetchWidgetsCards,
  type WidgetCardResponse,
  type WidgetCardsFilter,
} from "../services/widgets-cards.service";

export function useWidgetsCards(filter?: WidgetCardsFilter, organizationId?: number | null) {
  return useQuery({
    queryKey: [
      "widgets-cards",
      filter?.from,
      filter?.to,
      filter?.customerId,
      filter?.itemTypes?.join(","),
      organizationId,
    ],
    queryFn: () => fetchWidgetsCards(filter, organizationId),
    staleTime: 30_000,
  });
}

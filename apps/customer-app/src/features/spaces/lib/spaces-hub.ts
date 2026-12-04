import { appHref } from "@customer-app/shared/lib/app-href";

/** Tabs of the My Spaces hub (`/leases`). */
export type SpacesHubTab = "contracts" | "holds" | "maintenance";

export function parseSpacesHubTab(raw: string | null): SpacesHubTab {
  return raw === "holds" || raw === "maintenance" ? raw : "contracts";
}

/** Deep link into a My Spaces hub tab. */
export function spacesHubHref(tab: SpacesHubTab = "contracts"): string {
  return tab === "contracts" ? appHref("leases") : appHref("leases") + "?tab=" + tab;
}

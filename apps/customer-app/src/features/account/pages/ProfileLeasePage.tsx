import { Button } from "@repo/ui";

export function ProfileLeasePage() {
  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card p-4">
      <span className="inline-block rounded-full bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-900">
        Active
      </span>
      <h1 className="text-lg font-bold">Dedicated desk lease</h1>
      <p className="text-sm text-muted-foreground">1 Jan 2026 — 31 Dec 2026</p>
      <p className="text-sm">Desk B2-04 · Siam Square Hub · Floor 2</p>
      <p className="font-semibold">฿ 8,500 / month</p>
      <Button variant="outline" className="w-full">
        Contact manager about renewal
      </Button>
    </div>
  );
}

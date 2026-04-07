import { Button } from "@repo/ui";

export function ProfilePaymentMethodsPage() {
  return (
    <div className="space-y-4">
      <Button size="sm">Add payment method</Button>
      <div className="rounded-2xl border border-border bg-card p-4">
        <p className="font-medium">Visa · 4242</p>
        <p className="text-sm text-muted-foreground">Expires 12/28 · Default</p>
      </div>
    </div>
  );
}

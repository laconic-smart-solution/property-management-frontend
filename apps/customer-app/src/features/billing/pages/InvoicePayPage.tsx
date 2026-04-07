import { useParams } from "react-router-dom";
import { Link } from "react-router-dom";
import { Button } from "@repo/ui";

export function InvoicePayPage() {
  const { invoiceId } = useParams();

  return (
    <div className="mx-auto max-w-md space-y-6">
      <div className="rounded-2xl border border-border bg-card p-4">
        <p className="text-sm text-muted-foreground">Amount due</p>
        <p className="text-3xl font-bold">฿ 8,500</p>
        <p className="mt-1 font-mono text-xs text-muted-foreground">{invoiceId}</p>
      </div>
      <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
        <p className="text-sm font-semibold">Payment method</p>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name="pm" defaultChecked /> Visa · 4242
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="radio" name="pm" /> Bank transfer (placeholder)
        </label>
      </div>
      <Button asChild className="w-full">
        <Link to="/billing/history" state={{ paid: true }}>
          Pay ฿ 8,500
        </Link>
      </Button>
    </div>
  );
}

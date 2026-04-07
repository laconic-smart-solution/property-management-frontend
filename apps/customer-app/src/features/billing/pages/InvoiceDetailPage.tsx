import { useParams } from "react-router-dom";
import { Link } from "react-router-dom";
import { Button } from "@repo/ui";

export function InvoiceDetailPage() {
  const { invoiceId } = useParams();

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-lg font-semibold">INV-2026-0042</p>
        <p className="text-sm text-muted-foreground">Invoice · {invoiceId}</p>
      </div>
      <div className="overflow-hidden rounded-2xl border border-border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="px-3 py-2 text-left font-medium">Description</th>
              <th className="px-3 py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-t border-border">
              <td className="px-3 py-2">Desk rental — March 2026</td>
              <td className="px-3 py-2 text-right">฿ 8,000</td>
            </tr>
            <tr className="border-t border-border">
              <td className="px-3 py-2">Service fee</td>
              <td className="px-3 py-2 text-right">฿ 500</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="text-right text-lg font-bold">Total ฿ 8,500</p>
      <Button asChild className="w-full">
        <Link to={`/billing/${invoiceId ?? "inv-1"}/pay`}>Pay now</Link>
      </Button>
    </div>
  );
}

import { Link } from "react-router-dom";
import { Button } from "@repo/ui";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@repo/ui";

const rows = [
  { id: "inv-1", num: "INV-2026-0042", due: "15 Apr 2026", title: "Monthly desk rental — March 2026", amount: 8500, status: "unpaid" as const },
  { id: "inv-2", num: "INV-2026-0038", due: "1 Mar 2026", title: "Meeting room usage", amount: 2400, status: "paid" as const },
];

export function BillingPage() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-xs text-amber-900/80">Outstanding</p>
          <p className="text-2xl font-bold text-amber-900">฿ 3,300</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Paid (month)</p>
          <p className="text-2xl font-bold">฿ 12,450</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Next due</p>
          <p className="text-xl font-semibold">15 Apr</p>
        </div>
      </div>
      <div className="flex justify-end">
        <Link to="/billing/history" className="text-sm font-medium text-primary hover:underline">
          Payment history →
        </Link>
      </div>
      <Tabs defaultValue="unpaid">
        <TabsList>
          <TabsTrigger value="unpaid">Unpaid</TabsTrigger>
          <TabsTrigger value="paid">Paid</TabsTrigger>
          <TabsTrigger value="all">All</TabsTrigger>
        </TabsList>
        <TabsContent value="unpaid" className="space-y-3 pt-4">
          {rows
            .filter((r) => r.status === "unpaid")
            .map((r) => (
              <div
                key={r.id}
                className="rounded-2xl border border-border bg-card p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-sm font-semibold">{r.num}</p>
                    <p className="text-xs text-muted-foreground">Due: {r.due}</p>
                    <p className="mt-1 text-sm">{r.title}</p>
                  </div>
                  <span className="rounded-full bg-orange-50 px-2 py-0.5 text-xs font-medium text-orange-900">
                    Unpaid
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-lg font-semibold">฿ {r.amount.toLocaleString()}</span>
                  <Button asChild size="sm">
                    <Link to={`/billing/${r.id}/pay`}>Pay now</Link>
                  </Button>
                </div>
              </div>
            ))}
        </TabsContent>
        <TabsContent value="paid" className="pt-4">
          <p className="text-sm text-muted-foreground">Paid invoices (dummy).</p>
        </TabsContent>
        <TabsContent value="all" className="pt-4">
          <p className="text-sm text-muted-foreground">All invoices (dummy).</p>
        </TabsContent>
      </Tabs>
    </div>
  );
}

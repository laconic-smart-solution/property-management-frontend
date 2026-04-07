export function PaymentHistoryPage() {
  const items = [
    { date: "28 Mar 2026", desc: "Invoice INV-2026-0038", amount: -12450, method: "Card" },
    { date: "15 Mar 2026", desc: "Invoice INV-2026-0021", amount: -8500, method: "QR" },
  ];
  return (
    <div className="space-y-3">
      {items.map((t) => (
        <div
          key={t.desc}
          className="flex items-center justify-between rounded-2xl border border-border bg-card p-4"
        >
          <div>
            <p className="text-sm font-medium">{t.desc}</p>
            <p className="text-xs text-muted-foreground">
              {t.date} · {t.method}
            </p>
          </div>
          <span className="font-semibold text-teal-700">{t.amount.toLocaleString()} ฿</span>
        </div>
      ))}
    </div>
  );
}

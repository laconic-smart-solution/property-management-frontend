import { Checkbox } from "@repo/ui";

const rows = [
  { label: "Booking updates", push: true, email: true },
  { label: "Payment reminders", push: true, email: true },
  { label: "Maintenance updates", push: true, email: false },
] as const;

export function ProfileNotificationSettingsPage() {
  return (
    <div className="overflow-hidden rounded-2xl border border-border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/50">
            <th className="px-3 py-2 text-left font-medium">Category</th>
            <th className="px-3 py-2 text-center">Push</th>
            <th className="px-3 py-2 text-center">Email</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.label}
              className="border-b border-border transition-colors last:border-b-0 hover:bg-muted/60"
            >
              <td className="px-3 py-3">{r.label}</td>
              <td className="px-3 py-3 text-center">
                <Checkbox defaultChecked={r.push} />
              </td>
              <td className="px-3 py-3 text-center">
                <Checkbox defaultChecked={r.email} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

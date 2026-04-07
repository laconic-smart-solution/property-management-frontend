import { Button } from "@repo/ui";

export function ProfileDocumentsPage() {
  return (
    <div className="space-y-4">
      <Button size="sm">Upload document</Button>
      <ul className="space-y-2">
        {["Lease agreement", "ID copy"].map((name) => (
          <li
            key={name}
            className="flex items-center justify-between rounded-2xl border border-border bg-card p-4"
          >
            <div>
              <p className="font-medium">{name}</p>
              <p className="text-xs text-muted-foreground">PDF · 240 KB</p>
            </div>
            <Button variant="outline" size="sm">
              Download
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}

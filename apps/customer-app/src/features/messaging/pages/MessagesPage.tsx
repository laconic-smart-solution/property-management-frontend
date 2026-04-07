import { Link } from "react-router-dom";

const threads = [
  {
    id: "c1",
    name: "Siam Square Hub — Management",
    initials: "SQ",
    preview: "Re: Parking access question…",
    time: "2 hours ago",
    unread: 1,
  },
  {
    id: "c2",
    name: "Silom Creative Space — Front Desk",
    initials: "SC",
    preview: "Your package has arrived…",
    time: "Yesterday",
    unread: 0,
  },
];

export function MessagesPage() {
  return (
    <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
      {threads.map((t) => (
        <li key={t.id}>
          <Link
            to={`/messages/${t.id}`}
            className="flex gap-3 p-4 transition-colors hover:bg-accent/50"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-primary">
              {t.initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-medium text-foreground">{t.name}</p>
              <p className="truncate text-sm text-muted-foreground">{t.preview}</p>
              <p className="mt-1 text-xs text-muted-foreground">{t.time}</p>
            </div>
            {t.unread > 0 ? (
              <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold text-primary-foreground">
                {t.unread}
              </span>
            ) : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}

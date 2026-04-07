import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Send } from "lucide-react";
import { Button } from "@repo/ui";

export function ChatThreadPage() {
  const { conversationId } = useParams();

  return (
    <div className="flex min-h-[70vh] flex-col">
      <div className="mb-4 flex items-center gap-3">
        <Button asChild variant="ghost" size="icon" className="shrink-0">
          <Link to="/messages" aria-label="Back">
            <ArrowLeft className="size-5" />
          </Link>
        </Button>
        <div>
          <p className="font-semibold">Siam Square Hub</p>
          <p className="text-xs text-muted-foreground">Property Manager · {conversationId}</p>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3">
        <p className="text-center text-xs text-muted-foreground">
          Booking confirmed for Meeting Room Alpha
        </p>
        <div className="ml-auto max-w-[85%] rounded-2xl bg-accent px-3 py-2 text-sm text-accent-foreground">
          Hi, can I get parking access for tomorrow?
        </div>
        <div className="max-w-[85%] rounded-2xl bg-muted px-3 py-2 text-sm">
          Sure, I will send you the QR code shortly.
        </div>
      </div>
      <div className="mt-6 flex gap-2">
        <input
          type="text"
          placeholder="Message"
          className="min-h-11 flex-1 rounded-full border border-border px-4 text-sm"
        />
        <Button size="icon" className="shrink-0 rounded-full">
          <Send className="size-4" />
        </Button>
      </div>
    </div>
  );
}

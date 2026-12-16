import { useEffect, useMemo, useRef, useState } from "react";
import { Bot, Send, X } from "lucide-react";
import { Button, Input, cn } from "@repo/ui";
import { useAskCustomerAssistant } from "@customer-app/shared/queries/customer-assistant.query";
import type { CustomerAssistantType } from "@customer-app/shared/types/customer-assistant.types";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  time: Date;
};

const ASSISTANT_TABS: { value: CustomerAssistantType; label: string }[] = [
  { value: "booking", label: "My Bookings & Billing" },
  { value: "property", label: "Spaces & Pricing" },
];

const STARTER_PROMPTS: Record<CustomerAssistantType, string[]> = {
  booking: [
    "How do I pay my invoice?",
    "What is the cancellation policy?",
    "When is my next booking?",
  ],
  property: [
    "Find a meeting room for 6 people",
    "What spaces are available for rent?",
    "Do you offer day passes?",
  ],
};

const PLACEHOLDER: Record<CustomerAssistantType, string> = {
  booking: "Ask about your bookings or invoices…",
  property: "Ask about spaces or pricing…",
};

function formatTime(value: Date): string {
  return value.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/**
 * Floating AI assistant. Pass `className` to adjust visibility/position per layout
 * (e.g. hide on the mobile chat view so it never covers the send button).
 */
export function BookingAssistantWidget({ className }: { className?: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeAssistant, setActiveAssistant] =
    useState<CustomerAssistantType>("booking");
  const [question, setQuestion] = useState("");
  const [messagesByAssistant, setMessagesByAssistant] = useState<
    Record<CustomerAssistantType, ChatMessage[]>
  >({
    booking: [],
    property: [],
  });
  const askMutation = useAskCustomerAssistant();
  const scrollRef = useRef<HTMLDivElement>(null);

  const introByAssistant = useMemo<Record<CustomerAssistantType, ChatMessage>>(
    () => ({
      booking: {
        id: "assistant-intro-booking",
        role: "assistant",
        text: "Hi! I can help with your bookings, invoices and next steps.",
        time: new Date(),
      },
      property: {
        id: "assistant-intro-property",
        role: "assistant",
        text: "Hi! Ask me about spaces, pricing and what's available.",
        time: new Date(),
      },
    }),
    [],
  );

  const activeMessages = messagesByAssistant[activeAssistant];

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [activeMessages.length, askMutation.isPending, isOpen, activeAssistant]);

  const appendAssistantMessage = (assistant: CustomerAssistantType, text: string) => {
    setMessagesByAssistant((prev) => ({
      ...prev,
      [assistant]: [
        ...prev[assistant],
        { id: `assistant-${Date.now()}`, role: "assistant", text, time: new Date() },
      ],
    }));
  };

  const send = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed || askMutation.isPending) return;
    const assistant = activeAssistant;

    setMessagesByAssistant((prev) => ({
      ...prev,
      [assistant]: [
        ...prev[assistant],
        { id: `user-${Date.now()}`, role: "user", text: trimmed, time: new Date() },
      ],
    }));
    setQuestion("");

    askMutation.mutate(
      { question: trimmed, assistant },
      {
        onSuccess: (response) => {
          const text = [response.answer, ...response.nextActions].filter(Boolean).join("\n");
          appendAssistantMessage(assistant, text || "I could not find an answer right now.");
        },
        onError: () => {
          appendAssistantMessage(
            assistant,
            "Sorry, I couldn't reach the assistant just now. Please try again in a moment.",
          );
        },
      },
    );
  };

  return (
    <div className={cn("fixed bottom-20 right-4 z-50 lg:bottom-6 lg:right-6", className)}>
      {isOpen ? (
        <div
          role="dialog"
          aria-label="AI assistant"
          className="flex h-[min(30rem,calc(100dvh-8rem))] w-[min(calc(100vw-2rem),24rem)] flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Bot className="size-4 text-primary" />
              AI assistant
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsOpen(false)}
              aria-label="Close assistant"
            >
              <X className="size-4" />
            </Button>
          </div>

          <div className="flex items-center gap-2 border-b border-border px-3 py-2">
            {ASSISTANT_TABS.map((tab) => (
              <Button
                key={tab.value}
                type="button"
                size="sm"
                className="rounded-full"
                variant={activeAssistant === tab.value ? "default" : "outline"}
                onClick={() => setActiveAssistant(tab.value)}
              >
                {tab.label}
              </Button>
            ))}
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto bg-muted/20 px-3 py-4">
            <div className="space-y-4 pb-1">
              {[introByAssistant[activeAssistant], ...activeMessages].map((message) => {
                const isUser = message.role === "user";
                return (
                  <div
                    key={message.id}
                    className={cn("flex", isUser ? "justify-end" : "justify-start")}
                  >
                    {isUser ? (
                      <div className="max-w-[80%] rounded-2xl bg-primary px-3 py-2 text-sm text-primary-foreground shadow-sm">
                        <p className="whitespace-pre-wrap">{message.text}</p>
                        <p className="mt-1 text-[10px] text-primary-foreground/80">
                          {formatTime(message.time)}
                        </p>
                      </div>
                    ) : (
                      <div className="flex max-w-[92%] items-start gap-2">
                        <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
                          AI
                        </span>
                        <div className="rounded-xl bg-background px-3 py-2 text-sm text-foreground shadow-sm ring-1 ring-border/60">
                          <p className="whitespace-pre-wrap leading-6">{message.text}</p>
                          <p className="mt-1 text-[10px] text-muted-foreground">
                            {formatTime(message.time)}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {activeMessages.length === 0 ? (
                <div className="flex flex-wrap gap-2 pl-8" aria-label="Suggested questions">
                  {STARTER_PROMPTS[activeAssistant].map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => send(prompt)}
                      disabled={askMutation.isPending}
                      className="rounded-full border border-border bg-card px-3 py-1.5 text-left text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 disabled:opacity-60"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              ) : null}

              {askMutation.isPending ? (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="inline-flex size-6 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
                    AI
                  </span>
                  <span>Typing…</span>
                </div>
              ) : null}
            </div>
          </div>

          <div className="border-t border-border p-3">
            <div className="flex items-center gap-2">
              <Input
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    send(question);
                  }
                }}
                placeholder={PLACEHOLDER[activeAssistant]}
              />
              <Button
                type="button"
                size="icon"
                onClick={() => send(question)}
                disabled={!question.trim() || askMutation.isPending}
                aria-label="Send message"
              >
                <Send className="size-4" />
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <Button
          type="button"
          size="icon"
          className="h-14 w-14 rounded-full shadow-lg"
          onClick={() => setIsOpen(true)}
          aria-label="Open AI assistant"
        >
          <Bot className="size-6" />
        </Button>
      )}
    </div>
  );
}

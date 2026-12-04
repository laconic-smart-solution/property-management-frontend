import { useMemo, useState } from "react";
import { Bot, Send, X } from "lucide-react";
import { Button, Input } from "@repo/ui";
import { useAskCustomerAssistant } from "@customer-app/shared/queries/customer-assistant.query";
import type { CustomerAssistantType } from "@customer-app/shared/types/customer-assistant.types";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  time: Date;
};

function formatTime(value: Date): string {
  return value.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function BookingAssistantWidget() {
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

  const introByAssistant = useMemo<Record<CustomerAssistantType, ChatMessage>>(
    () => ({
      booking: {
        id: "assistant-intro-booking",
        role: "assistant",
        text: "Hi! I can help explain your bookings, references, and next steps.",
        time: new Date(),
      },
      property: {
        id: "assistant-intro-property",
        role: "assistant",
        text: "Hi! I can help answer questions about properties, units, and related options.",
        time: new Date(),
      },
    }),
    [],
  );

  const activeMessages = messagesByAssistant[activeAssistant];

  const sendMessage = () => {
    const trimmed = question.trim();
    if (!trimmed || askMutation.isPending) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text: trimmed,
      time: new Date(),
    };
    setMessagesByAssistant((prev) => ({
      ...prev,
      [activeAssistant]: [...prev[activeAssistant], userMessage],
    }));
    setQuestion("");

    askMutation.mutate(
      { question: trimmed, assistant: activeAssistant },
      {
        onSuccess: (response) => {
          const assistantText = [response.answer, ...response.nextActions]
            .filter(Boolean)
            .join("\n");
          setMessagesByAssistant((prev) => ({
            ...prev,
            [activeAssistant]: [
              ...prev[activeAssistant],
              {
                id: `assistant-${Date.now()}`,
                role: "assistant",
                text: assistantText || "I could not find an answer right now.",
                time: new Date(),
              },
            ],
          }));
        },
      },
    );
  };

  return (
    <div className="fixed bottom-20 right-4 z-50 lg:bottom-6 lg:right-6">
      {isOpen ? (
        <div className="flex h-120 w-[min(90vw,24rem)] flex-col overflow-hidden rounded-xl border border-border bg-background shadow-2xl">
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
            <Button
              type="button"
              size="sm"
              variant={activeAssistant === "booking" ? "default" : "outline"}
              onClick={() => setActiveAssistant("booking")}
            >
              My Reservation
            </Button>
            <Button
              type="button"
              size="sm"
              variant={activeAssistant === "property" ? "default" : "outline"}
              onClick={() => setActiveAssistant("property")}
            >
              New Booking
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto bg-muted/20 px-3 py-4">
            <div className="space-y-4 pb-1">
              {[introByAssistant[activeAssistant], ...activeMessages].map(
                (message) => {
                  const isUser = message.role === "user";
                  return (
                    <div
                      key={message.id}
                      className={`flex ${isUser ? "justify-end" : "justify-start"}`}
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
                          <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-foreground text-[10px] font-semibold text-background">
                            AI
                          </span>
                          <div className="rounded-xl bg-background px-3 py-2 text-sm text-foreground shadow-sm ring-1 ring-border/60">
                            <p className="whitespace-pre-wrap leading-6">
                              {message.text}
                            </p>
                            <p className="mt-1 text-[10px] text-muted-foreground">
                              {formatTime(message.time)}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                },
              )}
              {askMutation.isPending ? (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="inline-flex size-6 items-center justify-center rounded-full bg-foreground text-[10px] font-semibold text-background">
                    AI
                  </span>
                  <span>Typing...</span>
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
                    sendMessage();
                  }
                }}
                placeholder={
                  activeAssistant === "booking"
                    ? "Ask about your booking..."
                    : "Ask about properties or units..."
                }
              />
              <Button
                type="button"
                size="icon"
                onClick={sendMessage}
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

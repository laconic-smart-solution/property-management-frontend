import type { ChatMessage, ChatWireMessageStatus } from "./chat.types";

const defaultSender: ChatMessage["sender"] = {
  senderId: 0,
  profileUrl: "",
  isAdmin: false,
  name: "",
};

function coerceAuthServerUserId(raw: unknown): string | null {
  if (raw == null) return null;
  const s = String(raw).trim();
  return s.length > 0 ? s : null;
}

function coerceSender(raw: unknown): ChatMessage["sender"] {
  if (!raw || typeof raw !== "object") return { ...defaultSender };
  const s = raw as Record<string, unknown>;
  const senderId = Number(s.senderId ?? (s as { id?: unknown }).id);
  return {
    senderId: Number.isFinite(senderId) ? senderId : 0,
    profileUrl: String(s.profileUrl ?? ""),
    isAdmin: Boolean(s.isAdmin),
    name: String(s.name ?? ""),
  };
}

/** Normalizes a socket JSON body into {@link ChatMessage}. */
export function normalizeSocketChatPayload(raw: unknown): ChatMessage | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const messageId = Number(r.messageId);
  if (!Number.isFinite(messageId)) return null;

  const status = (r.status ?? "SENT") as ChatWireMessageStatus;
  const senderRaw = r.sender;
  const sender =
    senderRaw && typeof senderRaw === "object"
      ? coerceSender(senderRaw)
      : coerceSender({
          senderId: r.senderId,
          profileUrl: r.profileUrl,
          isAdmin: r.isAdmin,
          name: r.name,
        });

  const senderAuthFromNested =
    senderRaw && typeof senderRaw === "object"
      ? coerceAuthServerUserId(
          (senderRaw as Record<string, unknown>).senderAuthServerUserId,
        )
      : null;

  return {
    messageId,
    message: String(r.message ?? ""),
    file: r.file == null ? null : String(r.file),
    sender,
    senderAuthServerUserId:
      coerceAuthServerUserId(r.senderAuthServerUserId) ?? senderAuthFromNested,
    createdAt: String(r.createdAt ?? r.created_at ?? Date.now()),
    status,
    event: r.event == null ? null : String(r.event),
  };
}

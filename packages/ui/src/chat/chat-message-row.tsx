import { useState } from "react";
import { Check, CheckCheck, Download, FileText, Pencil, Shield, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { Button } from "../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import { Textarea } from "../components/ui/textarea";
import { ConfirmAlertModal } from "../components/ui/confirm-alert-modal";
import { cn } from "../lib/utils";
import type { ChatMessage, ChatWireMessageStatus } from "./chat.types";

const STATUS_LABELS: Record<ChatWireMessageStatus, string> = {
  SENT: "Sent",
  DELIVERED: "Delivered",
  READ: "Read",
  DELETED: "Deleted",
  EDITED: "Edited",
};

function isImageFile(url: string) {
  const clean = url.split("?image=")[1] ?? url;
  const ext = clean.split(".").pop()?.toLowerCase() ?? "";
  return ["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp", "avif"].includes(ext);
}

function formatChatTimestamp(createdAt: string): string {
  const n = Number(createdAt);
  const d = Number.isFinite(n) && String(createdAt).trim() !== "" ? new Date(n) : new Date(createdAt);
  if (Number.isNaN(d.getTime())) return "";
  return format(d, "HH:mm");
}

function StatusBadge({ status, isMe }: { status: ChatWireMessageStatus; isMe: boolean }) {
  if (status === "DELETED") return null;
  const isRead = status === "READ";
  return (
    <span
      className={cn(
        "flex items-center gap-0.5 text-[10px] tracking-wide",
        isMe ? "text-primary-foreground/80" : "text-muted-foreground",
      )}
    >
      {status === "EDITED" && "Edited"}
      {(status === "SENT" || status === "DELIVERED" || status === "READ") && (
        <>
          {status === "SENT" && <Check className="size-3" />}
          {(status === "DELIVERED" || status === "READ") && (
            <CheckCheck className={cn("size-3", isRead && "text-blue-300")} />
          )}
          <span>{STATUS_LABELS[status]}</span>
        </>
      )}
    </span>
  );
}

function SenderAvatar({
  name,
  src,
  isMe,
  isShowAvatar,
  ringClass,
}: {
  name: string;
  src?: string;
  isMe: boolean;
  isShowAvatar: boolean;
  ringClass?: string;
}) {
  if (!isShowAvatar) return null;
  const label = name.trim() || "User";
  return (
    <div
      className={cn(
        "mb-2 flex w-full max-w-full items-center gap-2",
        isMe ? "justify-end" : "justify-start",
      )}
    >
      {!isMe && (
        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-muted text-[10px] font-semibold",
            ringClass,
          )}
        >
          {src ? (
            <img src={src} alt="" className="size-full object-cover" />
          ) : (
            label.slice(0, 2).toUpperCase()
          )}
        </span>
      )}
      <span className="max-w-[min(100%,240px)] truncate text-xs font-medium text-muted-foreground">
        {label}
      </span>
    </div>
  );
}

export type ChatMessageRowProps = {
  message: ChatMessage;
  currentUserId: number;
  isShowAvatar?: boolean;
  onDelete?: (messageId: number, senderId: number) => void;
  onEdit?: (messageId: number, newMessage: string, senderId: number) => void;
};

export function ChatMessageRow({
  message,
  currentUserId,
  isShowAvatar = true,
  onDelete,
  onEdit,
}: ChatMessageRowProps) {
  const isMe = message.sender.senderId === currentUserId;
  const status = (message.status ?? "SENT") as ChatWireMessageStatus;
  const isDeleted = status === "DELETED";
  const time = formatChatTimestamp(message.createdAt);

  if (message.event === "CHAT_ROOM_UPDATED") {
    return (
      <div className="flex justify-center py-2">
        <p className="max-w-[90%] rounded-full bg-muted/80 px-3 py-1 text-center text-xs text-muted-foreground">
          {message.message?.trim() || "Conversation updated"}
        </p>
      </div>
    );
  }

  if (message.file) {
    const image = isImageFile(message.file);
    return (
      <div className={cn("flex w-full", isMe ? "justify-end" : "justify-start")}>
        <div
          className={cn(
            "mb-2.5 flex w-full max-w-[78%] flex-col gap-1.5",
            isShowAvatar ? "mt-2.5" : "mt-0",
            isMe ? "items-end" : "items-start",
          )}
        >
          <SenderAvatar
            name={message.sender.name}
            src={message.sender.profileUrl}
            isMe={isMe}
            isShowAvatar={isShowAvatar}
          />
          <div
            className={cn(
              "w-fit max-w-full overflow-hidden rounded-2xl border px-3 py-2 shadow-sm",
              isMe ? "rounded-br-md border-primary/40 bg-primary text-primary-foreground" : "rounded-bl-md bg-muted",
            )}
          >
            {image ? (
              <a href={message.file} target="_blank" rel="noreferrer" className="block">
                <img src={message.file} alt="" className="max-h-64 max-w-full rounded-lg object-contain" />
              </a>
            ) : (
              <a
                href={message.file}
                target="_blank"
                rel="noreferrer"
                className={cn(
                  "flex items-center gap-2 text-sm underline-offset-2 hover:underline",
                  isMe ? "text-primary-foreground" : "text-foreground",
                )}
              >
                <FileText className="size-4 shrink-0" />
                <span className="break-all">File attachment</span>
                <Download className="size-4 shrink-0 opacity-70" />
              </a>
            )}
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  "whitespace-nowrap text-xs",
                  isMe ? "text-primary-foreground/80" : "text-muted-foreground",
                )}
              >
                {time}
              </span>
              <StatusBadge status={status} isMe={isMe} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (message.sender.isAdmin) {
    return (
      <AdminChatBubble
        message={message}
        isMe={isMe}
        isShowAvatar={isShowAvatar}
        status={status}
        isDeleted={isDeleted}
        time={time}
        onDelete={onDelete}
        onEdit={onEdit}
      />
    );
  }

  return (
    <UserTextBubble
      message={message}
      isMe={isMe}
      isShowAvatar={isShowAvatar}
      status={status}
      isDeleted={isDeleted}
      time={time}
      onDelete={onDelete}
      onEdit={onEdit}
    />
  );
}

function UserTextBubble({
  message,
  isMe,
  isShowAvatar,
  status,
  isDeleted,
  time,
  onDelete,
  onEdit,
}: {
  message: ChatMessage;
  isMe: boolean;
  isShowAvatar: boolean;
  status: ChatWireMessageStatus;
  isDeleted: boolean;
  time: string;
  onDelete?: (messageId: number, senderId: number) => void;
  onEdit?: (messageId: number, newMessage: string, senderId: number) => void;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [editText, setEditText] = useState(message.message);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleSave = () => {
    const trimmed = editText?.trim();
    if (trimmed && trimmed !== message.message && onEdit && trimmed.length > 0) {
      onEdit(message.messageId, trimmed, message.sender.senderId);
    }
    setEditOpen(false);
  };

  return (
    <div className={cn("flex w-full", isMe ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "mb-2.5 flex w-full max-w-[78%] flex-col gap-1.5",
          isShowAvatar ? "mt-2.5" : "mt-0",
          isMe ? "items-end" : "items-start",
        )}
      >
        <SenderAvatar
          name={message.sender.name}
          src={message.sender.profileUrl}
          isMe={isMe}
          isShowAvatar={isShowAvatar}
        />
        <div
          className={cn(
            "w-fit max-w-full rounded-2xl border px-4 py-3 shadow-sm",
            isMe
              ? "rounded-br-md border-primary/80 bg-primary text-primary-foreground"
              : "rounded-bl-md bg-muted",
            isDeleted && "border-border bg-muted/70 text-muted-foreground opacity-90",
          )}
        >
          {isDeleted ? (
            <p className="text-sm italic">Message deleted</p>
          ) : (
            <p className="whitespace-pre-wrap text-sm leading-relaxed">{message.message}</p>
          )}
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "whitespace-nowrap text-xs",
                isMe ? "text-primary-foreground/80" : "text-muted-foreground",
              )}
            >
              {time}
            </span>
            {status === "EDITED" && !isDeleted && (
              <span className={cn("text-[10px]", isMe ? "text-primary-foreground/70" : "text-muted-foreground")}>
                (edited)
              </span>
            )}
            <StatusBadge status={status} isMe={isMe} />
          </div>
        </div>

        {isMe && (onEdit || onDelete) && (
          <div className="flex gap-1.5">
            {onEdit && !isDeleted && (
              <Button type="button" variant="outline" size="icon" className="size-8" onClick={() => setEditOpen(true)}>
                <Pencil className="size-3.5" />
              </Button>
            )}
            {onDelete && message.status !== "DELETED" && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-8 text-destructive"
                  onClick={() => setConfirmOpen(true)}
                >
                  <Trash2 className="size-3.5" />
                </Button>
                <ConfirmAlertModal
                  open={confirmOpen}
                  onOpenChange={setConfirmOpen}
                  title="Delete message"
                  description="Are you sure you want to delete this message?"
                  confirmLabel="Delete"
                  cancelLabel="Cancel"
                  destructive
                  onConfirm={() => onDelete(message.messageId, message.sender.senderId)}
                />
              </>
            )}
          </div>
        )}
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit message</DialogTitle>
          </DialogHeader>
          <Textarea value={editText} onChange={(e) => setEditText(e.target.value)} rows={4} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!editText?.trim() || editText?.trim() === message.message}
              onClick={handleSave}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AdminChatBubble({
  message,
  isMe,
  isShowAvatar,
  status,
  isDeleted,
  time,
  onDelete,
  onEdit,
}: {
  message: ChatMessage;
  isMe: boolean;
  isShowAvatar: boolean;
  status: ChatWireMessageStatus;
  isDeleted: boolean;
  time: string;
  onDelete?: (messageId: number, senderId: number) => void;
  onEdit?: (messageId: number, newMessage: string, senderId: number) => void;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [editText, setEditText] = useState(message.message);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleSave = () => {
    const trimmed = editText?.trim();
    if (trimmed && trimmed !== message.message && onEdit && trimmed.length > 0) {
      onEdit(message.messageId, trimmed, message.sender.senderId);
    }
    setEditOpen(false);
  };

  const name = message.sender.name?.trim() || "Admin";

  return (
    <div className={cn("flex w-full", isMe ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "mb-2.5 flex w-full max-w-[min(100%,85%)] flex-col gap-1.5 sm:max-w-[78%]",
          isShowAvatar ? "mt-2.5" : "mt-0",
          isMe ? "items-end" : "items-start",
        )}
      >
        {isShowAvatar && (
          <div
            className={cn(
              "mb-2 flex w-full max-w-full items-center gap-2",
              isMe ? "justify-end" : "justify-start",
            )}
          >
            {!isMe && (
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-blue-500/40 bg-blue-500/10 text-[10px] font-semibold text-blue-700 dark:text-blue-200">
                {message.sender.profileUrl ? (
                  <img src={message.sender.profileUrl} alt="" className="size-full rounded-full object-cover" />
                ) : (
                  name.slice(0, 2).toUpperCase()
                )}
              </span>
            )}
            <div className="flex min-w-0 max-w-[min(100%,280px)] flex-col gap-0.5">
              <span className="truncate text-xs font-semibold text-blue-900 dark:text-blue-100">{name}</span>
              <span className="inline-flex w-fit items-center gap-1 rounded-full border border-blue-600/35 bg-blue-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-blue-800 dark:text-blue-200">
                <Shield className="size-3 shrink-0" aria-hidden />
                Admin
              </span>
            </div>
          </div>
        )}

        <div
          className={cn(
            "relative w-fit max-w-full overflow-hidden rounded-2xl border border-blue-500/45 bg-linear-to-br from-slate-950 via-slate-900 to-slate-950 shadow-lg ring-1 ring-blue-400/25 dark:ring-blue-500/30",
            isMe ? "rounded-br-md" : "rounded-bl-md",
            isDeleted && "opacity-85",
          )}
        >
          <div className="relative px-4 pb-3 pt-4">
            <div className="mb-2 flex items-center gap-2 border-b border-blue-500/20 pb-2">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg text-blue-400">
                <Shield className="size-6" strokeWidth={2.2} aria-hidden />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-blue-300/95">Official message</p>
                <p className="text-[10px] text-blue-200/60">Sent by platform administration</p>
              </div>
            </div>
            {isDeleted ? (
              <p className="text-sm italic text-slate-500">Message deleted</p>
            ) : (
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-100">{message.message}</p>
            )}
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="whitespace-nowrap text-xs text-blue-200/65">{time}</span>
              {status === "EDITED" && !isDeleted && (
                <span className="text-[10px] text-blue-200/45">(edited)</span>
              )}
              <StatusBadge status={status} isMe />
            </div>
          </div>
        </div>

        {isMe && (onEdit || onDelete) && (
          <div className="flex gap-1.5">
            {onEdit && !isDeleted && (
              <Button type="button" variant="outline" size="icon" className="size-8" onClick={() => setEditOpen(true)}>
                <Pencil className="size-3.5" />
              </Button>
            )}
            {onDelete && message.status !== "DELETED" && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="size-8 text-destructive"
                  onClick={() => setConfirmOpen(true)}
                >
                  <Trash2 className="size-3.5" />
                </Button>
                <ConfirmAlertModal
                  open={confirmOpen}
                  onOpenChange={setConfirmOpen}
                  title="Delete message"
                  description="Are you sure you want to delete this message?"
                  confirmLabel="Delete"
                  cancelLabel="Cancel"
                  destructive
                  onConfirm={() => onDelete(message.messageId, message.sender.senderId)}
                />
              </>
            )}
          </div>
        )}
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit message</DialogTitle>
          </DialogHeader>
          <Textarea value={editText} onChange={(e) => setEditText(e.target.value)} rows={4} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={!editText?.trim() || editText?.trim() === message.message}
              onClick={handleSave}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

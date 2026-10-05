import { useMemo, useState } from "react";
import { Paperclip, Send } from "lucide-react";
import { Button } from "../components/ui/button";
import { Textarea } from "../components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import { cn } from "../lib/utils";
import type { ChatMessageSendPayload } from "./chat.types";

export type ChatComposerProps = {
  currentUserId: number;
  sendMessage: (data: ChatMessageSendPayload) => void;
  /** When set, attachment flow uploads then sends payload with `file` URL. */
  uploadAttachment?: (file: File) => Promise<string | null | undefined>;
  disabled?: boolean;
  className?: string;
  placeholder?: string;
  /** Rounded single-line composer (customer support threads). */
  variant?: "default" | "pill";
};

export function ChatComposer({
  currentUserId,
  sendMessage,
  uploadAttachment,
  disabled,
  className,
  placeholder = "Type a message...",
  variant = "default",
}: ChatComposerProps) {
  const [message, setMessage] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [uploading, setUploading] = useState(false);

  const canSendText = useMemo(() => Boolean(message?.trim()), [message]);
  const isImage = Boolean(file?.type?.startsWith("image/"));

  const handleSendText = () => {
    if (!canSendText) return;
    sendMessage({
      message: message.trim(),
      senderId: currentUserId,
      status: "SENT",
    });
    setMessage("");
  };

  const handleConfirmFile = async () => {
    if (!file || !uploadAttachment) {
      setDialogOpen(false);
      return;
    }
    setUploading(true);
    try {
      const url = await uploadAttachment(file);
      if (url) {
        sendMessage({
          message: "file uploaded",
          senderId: currentUserId,
          status: "SENT",
          file: url,
        });
      }
    } finally {
      setUploading(false);
      setFile(null);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
      setDialogOpen(false);
    }
  };

  const pill = variant === "pill";

  return (
    <div className={cn("w-full px-4 py-4 md:px-6", className)}>
      <div className={cn("flex w-full items-end gap-2", pill && "items-center gap-2")}>
        <Textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSendText();
            }
          }}
          placeholder={placeholder}
          disabled={disabled}
          className={cn(
            "min-h-[52px] flex-1 resize-none",
            pill && "min-h-11 rounded-full px-4 py-2.5 shadow-none",
          )}
          rows={pill ? 1 : 2}
        />

        {uploadAttachment ? (
          <label className={cn("shrink-0 cursor-pointer", disabled && "pointer-events-none opacity-50")}>
            <input
              type="file"
              className="hidden"
              accept="image/*,application/pdf,application/zip,application/x-zip-compressed"
              disabled={disabled}
              onChange={(e) => {
                const selected = e.target.files?.[0];
                if (!selected) return;
                setFile(selected);
                if (selected.type.startsWith("image/")) {
                  setPreviewUrl(URL.createObjectURL(selected));
                } else {
                  setPreviewUrl(null);
                }
                setDialogOpen(true);
                e.target.value = "";
              }}
            />
            <Button type="button" variant="outline" size="icon" asChild>
              <span>
                <Paperclip className="size-5" />
              </span>
            </Button>
          </label>
        ) : null}

        <Button
          type="button"
          size="icon"
          className={cn("shrink-0", pill && "size-11 rounded-full")}
          disabled={disabled || !canSendText}
          onClick={handleSendText}
        >
          <Send className="size-4" />
        </Button>
      </div>
      {pill ? null : (
        <p className="mt-2 text-xs text-muted-foreground">Enter to send · Shift+Enter for new line</p>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{isImage ? "Send image" : "Send file"}</DialogTitle>
          </DialogHeader>
          {isImage && previewUrl ? (
            <img src={previewUrl} alt="" className="max-h-64 w-full rounded-md object-contain" />
          ) : (
            <p className="text-sm text-muted-foreground">{file?.name}</p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setDialogOpen(false);
                setFile(null);
                if (previewUrl) URL.revokeObjectURL(previewUrl);
                setPreviewUrl(null);
              }}
            >
              Cancel
            </Button>
            <Button type="button" disabled={!file || uploading} onClick={() => void handleConfirmFile()}>
              {uploading ? "Sending…" : "Send"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

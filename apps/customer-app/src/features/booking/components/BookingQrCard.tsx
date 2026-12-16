import { Download, QrCode } from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import { useRef } from "react";
import { Button } from "@repo/ui";

/** Prefix the front-desk scanner looks for. Keep in sync with apps/front-desk/src/lib/parse-booking-qr.ts. */
export const BOOKING_QR_PREFIX = "PMS-BOOKING:";

const QR_SIZE = 240;

type BookingQrCardProps = {
  bookingReference: string;
  unitName?: string | null;
  dateLabel?: string | null;
};

/** Booking QR for the front-desk check-in scan, with "Save image" (PNG). */
export function BookingQrCard({ bookingReference, unitName, dateLabel }: BookingQrCardProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const value = `${BOOKING_QR_PREFIX}${bookingReference}`;

  const saveImage = () => {
    const qr = wrapRef.current?.querySelector("canvas");
    if (!qr) return;
    const pad = 32;
    const headerH = 56;
    const footerH = 72;
    const out = document.createElement("canvas");
    out.width = QR_SIZE * 2 + pad * 2;
    out.height = QR_SIZE * 2 + pad * 2 + headerH + footerH;
    const ctx = out.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.fillStyle = "#134e4a";
    ctx.textAlign = "center";
    ctx.font = "bold 26px sans-serif";
    ctx.fillText("Booking QR", out.width / 2, pad + 14);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(qr, pad, pad + headerH, QR_SIZE * 2, QR_SIZE * 2);
    ctx.fillStyle = "#161b19";
    ctx.font = "bold 24px monospace";
    const textY = pad + headerH + QR_SIZE * 2 + 36;
    ctx.fillText(bookingReference, out.width / 2, textY);
    ctx.fillStyle = "#5c6560";
    ctx.font = "18px sans-serif";
    const sub = [unitName, dateLabel].filter(Boolean).join(" · ");
    if (sub) ctx.fillText(sub, out.width / 2, textY + 30);
    const a = document.createElement("a");
    a.href = out.toDataURL("image/png");
    a.download = `booking-${bookingReference}.png`;
    a.click();
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="h-1 w-full bg-brass" />
      <div className="flex flex-col items-center gap-4 p-5 text-center">
        <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          <QrCode className="size-3.5" />
          Booking QR
        </div>
        <div ref={wrapRef} className="rounded-xl border border-border bg-white p-3">
          <QRCodeCanvas value={value} size={QR_SIZE} level="M" marginSize={1} />
        </div>
        <p className="max-w-xs text-xs text-muted-foreground">
          Show this QR at the front desk when you arrive to check in.
        </p>
        <Button type="button" variant="outline" className="h-10 w-full" onClick={saveImage}>
          <Download className="mr-2 size-4" />
          Save image
        </Button>
      </div>
    </div>
  );
}

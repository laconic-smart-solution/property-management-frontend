import { ImageIcon } from "lucide-react";
import { cn } from "@customer-app/lib/cn";

export function SpacePhotoPlaceholder({
  className,
  label = "Space photo",
}: {
  className?: string;
  label?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl bg-muted text-muted-foreground",
        className,
      )}
    >
      <ImageIcon className="mb-1 size-8 opacity-40" aria-hidden />
      <span className="text-xs font-medium">{label}</span>
    </div>
  );
}

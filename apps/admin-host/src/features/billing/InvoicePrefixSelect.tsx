import { useEffect, useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Button,
  cn,
} from "@repo/ui";
import {
  getInvcPrefixes,
  type InvcPrefix,
} from "@/shared/api/lily-invc-prefix-api";
import { ChevronDown, Sparkles } from "lucide-react";

type Props = {
  onSelect: (prefix: InvcPrefix) => void;
  onOpenManager?: () => void;
  className?: string;
};

export function InvoicePrefixSelect({ onSelect, onOpenManager, className }: Props) {
  const [prefixes, setPrefixes] = useState<InvcPrefix[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const fetchPrefixes = () => {
      setLoading(true);
      void getInvcPrefixes()
        .then((data) => {
          if (active) setPrefixes(data);
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    };

    fetchPrefixes();

    const handleChanged = () => {
      fetchPrefixes();
    };
    window.addEventListener("invoice-prefixes-changed", handleChanged);
    return () => {
      active = false;
      window.removeEventListener("invoice-prefixes-changed", handleChanged);
    };
  }, []);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className={cn(
            "h-7 gap-1 px-2 text-[11px] font-medium border-amber-500/40 text-amber-800 dark:text-amber-300 hover:bg-amber-500/10 shrink-0 whitespace-nowrap",
            className
          )}
        >
          <Sparkles className="size-3 text-amber-500" />
          <span>Apply prefix template</span>
          <ChevronDown className="size-3 opacity-60 ml-0.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64 max-h-72 overflow-y-auto text-xs">
        <DropdownMenuLabel className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          Choose Detail Prefix
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {loading ? (
          <div className="py-2 px-3 text-center text-xs text-muted-foreground">
            Loading prefixes...
          </div>
        ) : prefixes.length === 0 ? (
          <div className="py-2 px-3 text-center text-xs text-muted-foreground">
            No prefixes found
          </div>
        ) : (
          prefixes.map((p) => (
            <DropdownMenuItem
              key={p.id}
              className="flex flex-col items-start gap-0.5 py-1.5 cursor-pointer"
              onClick={() => onSelect(p)}
            >
              <span className="font-semibold text-foreground text-xs">{p.name}</span>
              {p.description && (
                <span className="text-[11px] text-muted-foreground truncate w-full">
                  {p.description}
                </span>
              )}
            </DropdownMenuItem>
          ))
        )}
        {onOpenManager && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-xs text-primary font-medium cursor-pointer"
              onClick={onOpenManager}
            >
              + Manage prefixes...
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

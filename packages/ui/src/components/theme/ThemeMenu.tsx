import { Monitor, Moon, Sun } from "lucide-react";
import { Button } from "../ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { cn } from "../../lib/utils";
import {
  useAppTheme,
  type ThemePreference,
} from "../../providers/AppThemeProvider";

function labelFor(pref: ThemePreference): string {
  switch (pref) {
    case "light":
      return "Light";
    case "dark":
      return "Dark";
    default:
      return "System";
  }
}

export function ThemeMenu() {
  const { preference, effective, setPreference } = useAppTheme();

  const Icon = effective === "dark" ? Moon : Sun;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={`Theme: ${labelFor(preference)} (${effective} now)`}
        >
          <Icon className="size-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        {(
          [
            ["light", Sun],
            ["dark", Moon],
            ["system", Monitor],
          ] as const
        ).map(([value, ItemIcon]) => (
          <DropdownMenuItem
            key={value}
            onClick={() => setPreference(value)}
            className={cn("gap-2", preference === value && "bg-accent")}
          >
            <ItemIcon className="size-4 text-muted-foreground" />
            {labelFor(value)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

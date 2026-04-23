import { Monitor, Moon, Sun } from "lucide-react";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@repo/ui";
import { cn } from "@customer-app/lib/cn";
import {
  useCustomerTheme,
  type CustomerThemePreference,
} from "@customer-app/shared/providers/CustomerThemeProvider";

function labelFor(pref: CustomerThemePreference): string {
  switch (pref) {
    case "light":
      return "Light";
    case "dark":
      return "Dark";
    default:
      return "System";
  }
}

export function CustomerThemeMenu() {
  const { preference, effective, setPreference } = useCustomerTheme();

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

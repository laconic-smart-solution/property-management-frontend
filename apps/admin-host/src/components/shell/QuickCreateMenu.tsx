import { useMemo } from "react";
import type { LucideIcon } from "lucide-react";
import {
  CalendarPlus,
  ClipboardPlus,
  FilePlus2,
  FileSignature,
  Landmark,
  Plus,
  ReceiptText,
  Vault,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@repo/ui";
import {
  ModuleId,
  isModuleAllowed,
  useModuleAuthorization,
} from "@/modules";
import { isSessionAdmin } from "@/shared/auth/session-user-id";

type QuickCreateAction = {
  id: string;
  label: string;
  hint: string;
  to: string;
  icon: LucideIcon;
  moduleId: ModuleId;
  adminOnly?: boolean;
};

const QUICK_CREATE_ACTIONS: QuickCreateAction[] = [
  {
    id: "new-booking",
    label: "New Booking",
    hint: "Reserve a room or space",
    to: "/bookings/customer-bookings/new",
    icon: CalendarPlus,
    moduleId: ModuleId.Bookings,
  },
  {
    id: "new-invoice",
    label: "New Invoice",
    hint: "Issue a billing invoice (INVOICE NO)",
    to: "/billing/invoice/new",
    icon: FilePlus2,
    moduleId: ModuleId.Billing,
  },
  {
    id: "new-tax-invoice",
    label: "New Tax Invoice",
    hint: "Record a receipt (TAX INVOICE NO)",
    to: "/billing/receipt/new",
    icon: ReceiptText,
    moduleId: ModuleId.Billing,
  },
  {
    id: "new-contract",
    label: "New Contract",
    hint: "Create a service or lease agreement",
    to: "/contracts/new",
    icon: FileSignature,
    moduleId: ModuleId.ContractAgreement,
  },
  {
    id: "new-holding-deposit",
    label: "New Holding Deposit",
    hint: "Reserve a rentable unit with deposit",
    to: "/holding-deposit-agreements/new",
    icon: Vault,
    moduleId: ModuleId.HoldingDepositAgreement,
  },
  {
    id: "new-form-template",
    label: "New Form Template",
    hint: "Build an additional contract form",
    to: "/additional-forms/new",
    icon: ClipboardPlus,
    moduleId: ModuleId.AdditionalForms,
  },
  {
    id: "new-organization",
    label: "New Organization",
    hint: "Set up a new tenant workspace",
    to: "/organizations/new",
    icon: Landmark,
    moduleId: ModuleId.Organizations,
    adminOnly: true,
  },
];

export function QuickCreateMenu() {
  const navigate = useNavigate();
  const { allowedModules } = useModuleAuthorization();
  const platformAdmin = isSessionAdmin();

  const actions = useMemo(
    () =>
      QUICK_CREATE_ACTIONS.filter((a) => {
        if (a.adminOnly && !platformAdmin) return false;
        return isModuleAllowed(allowedModules, a.moduleId);
      }),
    [allowedModules, platformAdmin],
  );

  if (actions.length === 0) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          size="sm"
          className="h-9 gap-1.5 px-2.5 sm:px-3"
          aria-label="Quick create"
        >
          <Plus className="size-4" aria-hidden />
          <span className="hidden sm:inline">New</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={8}
        className="w-64 rounded-xl border-border p-1 shadow-lg"
      >
        <DropdownMenuLabel className="px-2 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          Quick Create
        </DropdownMenuLabel>
        <DropdownMenuSeparator className="my-1" />
        {actions.map((action) => (
          <DropdownMenuItem
            key={action.id}
            onClick={() => navigate(action.to)}
            className="cursor-pointer items-start gap-2.5 rounded-lg px-2 py-2"
          >
            <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md bg-accent text-accent-foreground">
              <action.icon className="size-3.5" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium leading-tight text-foreground">
                {action.label}
              </p>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {action.hint}
              </p>
            </div>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

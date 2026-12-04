import { useSearchParams } from "react-router-dom";
import { Bell, FileText, PenLine, Shield, User } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@repo/ui";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { toCustomerUserView } from "@customer-app/shared/lib/customer-user";
import { AccountDocumentsTab } from "../components/AccountDocumentsTab";
import { AccountESignTab } from "../components/AccountESignTab";
import { AccountInfoTab } from "../components/AccountInfoTab";
import { AccountNotificationsTab } from "../components/AccountNotificationsTab";
import { AccountSecurityTab } from "../components/AccountSecurityTab";

const TABS = [
  { value: "info", label: "Personal info", icon: User },
  { value: "security", label: "Security", icon: Shield },
  { value: "esign", label: "E-signature", icon: PenLine },
  { value: "documents", label: "Documents", icon: FileText },
  { value: "notifications", label: "Notifications", icon: Bell },
] as const;

type AccountTab = (typeof TABS)[number]["value"];

function parseTab(raw: string | null): AccountTab {
  return TABS.some((t) => t.value === raw) ? (raw as AccountTab) : "info";
}

/** Account settings hub: one page, tabs stored in `?tab=`. */
export function AccountPage() {
  const session = useAuthSession();
  const user = toCustomerUserView(session);
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = parseTab(searchParams.get("tab"));

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-10">
      <header className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
        {user.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt={user.fullName}
            className="size-20 shrink-0 rounded-2xl object-cover shadow-sm ring-1 ring-border"
          />
        ) : (
          <div className="flex size-20 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-2xl font-bold text-primary ring-1 ring-border">
            {user.initials}
          </div>
        )}
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {user.fullName}
          </h1>
          <p className="mt-1 truncate text-sm text-muted-foreground">{user.email}</p>
          <span className="mt-2 inline-block rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
            Customer account
          </span>
        </div>
      </header>

      <Tabs
        value={tab}
        onValueChange={(v) => setSearchParams(v === "info" ? {} : { tab: v }, { replace: true })}
        className="space-y-5"
      >
        <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-full border border-border bg-card p-1 sm:w-fit">
          {TABS.map(({ value, label, icon: Icon }) => (
            <TabsTrigger key={value} value={value} className="gap-1.5 rounded-full px-4 py-1.5">
              <Icon className="size-3.5" aria-hidden />
              {label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="info" className="mt-0">
          <AccountInfoTab user={user} />
        </TabsContent>
        <TabsContent value="security" className="mt-0">
          <AccountSecurityTab user={user} />
        </TabsContent>
        <TabsContent value="esign" className="mt-0">
          <AccountESignTab />
        </TabsContent>
        <TabsContent value="documents" className="mt-0">
          <AccountDocumentsTab />
        </TabsContent>
        <TabsContent value="notifications" className="mt-0">
          <AccountNotificationsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

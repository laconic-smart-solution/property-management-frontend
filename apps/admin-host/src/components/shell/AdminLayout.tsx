import { useState } from "react";
import { Outlet } from "react-router-dom";
import { AdminFooter } from "@/components/shell/AdminFooter";
import { Sidebar } from "@/components/shell/Sidebar";
import { TopBar } from "@/components/shell/TopBar";

export function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex h-dvh min-h-0 flex-col overflow-hidden bg-background">
      <TopBar
        onSidebarToggle={() => setCollapsed((c) => !c)}
        sidebarCollapsed={collapsed}
      />
      <div className="flex min-h-0 flex-1">
        <Sidebar collapsed={collapsed} />
        <main className="flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto overscroll-y-contain">
          <div className="mx-auto w-full max-w-7xl flex-1 p-6">
            <Outlet />
          </div>
          <AdminFooter />
        </main>
      </div>
    </div>
  );
}

import { Outlet } from "react-router-dom";
import { Toaster } from "@repo/ui";

export function RolePermissionModuleLayout() {
  return (
    <div className="min-h-0 flex-1 bg-stone-50 text-stone-900">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <Outlet />
      </div>
      <Toaster />
    </div>
  );
}

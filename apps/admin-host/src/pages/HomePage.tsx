import { PageHeader } from "@/components/shell/PageHeader";
import { HomeModuleTabs } from "@/features/home/HomeModuleTabs";

export function HomePage() {
  return (
    <div className="space-y-6">
      <HomeModuleTabs />
    </div>
  );
}

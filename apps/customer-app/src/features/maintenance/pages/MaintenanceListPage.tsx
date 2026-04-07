import { Link } from "react-router-dom";
import { Button } from "@repo/ui";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@repo/ui";

export function MaintenanceListPage() {
  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button asChild size="sm">
          <Link to="/maintenance/new">New request</Link>
        </Button>
      </div>
      <Tabs defaultValue="active">
        <TabsList>
          <TabsTrigger value="active">Active</TabsTrigger>
          <TabsTrigger value="completed">Completed</TabsTrigger>
          <TabsTrigger value="all">All</TabsTrigger>
        </TabsList>
        <TabsContent value="active" className="space-y-3 pt-4">
          <Link
            to="/maintenance/mr-23"
            className="block rounded-2xl border border-border bg-card p-4 shadow-sm"
          >
            <p className="font-mono text-sm text-muted-foreground">#MR-0023 · 2 days ago</p>
            <p className="mt-1 font-semibold">Air conditioning not working</p>
            <p className="text-sm text-muted-foreground">Hot Desk Zone · Floor 3</p>
            <span className="mt-2 inline-block rounded-full bg-indigo-50 px-2 py-0.5 text-xs text-indigo-900">
              In progress
            </span>
          </Link>
        </TabsContent>
        <TabsContent value="completed" className="pt-4">
          <p className="text-sm text-muted-foreground">Completed requests (dummy).</p>
        </TabsContent>
        <TabsContent value="all" className="pt-4">
          <p className="text-sm text-muted-foreground">All requests (dummy).</p>
        </TabsContent>
      </Tabs>
    </div>
  );
}

/**
 * Served at `/`. Valid customer-app routes include an organization code segment first
 * (e.g. `/acme/explore/units`). This page explains that for direct visits to the site root.
 */
export function CustomerRootPage() {
  return (
    <div className="mx-auto flex max-w-lg flex-col gap-4 px-6 py-24 text-center">
      <h1 className="text-2xl font-semibold tracking-tight text-foreground">
        Open your organization’s link
      </h1>
      <p className="text-muted-foreground">
        This site is opened with your organization in the address. Ask your property team
        for your link, or continue from an email or invitation you received.
      </p>
      <p className="text-xs text-muted-foreground">
        Expected URL pattern:{" "}
        <code className="rounded bg-muted px-1.5 py-0.5 text-foreground">
          /&lt;organization-code&gt;/…
        </code>
      </p>
    </div>
  );
}

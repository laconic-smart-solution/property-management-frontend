import type { ReactNode } from "react";

type MarketingDocumentProps = {
  title: string;
  children: ReactNode;
};

export function MarketingDocument({ title, children }: MarketingDocumentProps) {
  return (
    <div className="border-b border-border bg-[#F7F3F0]">
      <div className="mx-auto max-w-3xl px-6 py-14 sm:py-20 lg:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#8B6520]">
          Customer portal
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          {title}
        </h1>
        <div className="mt-10 space-y-6 text-base leading-relaxed text-muted-foreground [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-foreground [&_p]:text-muted-foreground">
          {children}
        </div>
      </div>
    </div>
  );
}

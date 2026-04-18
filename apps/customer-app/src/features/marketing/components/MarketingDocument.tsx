import type { ReactNode } from "react";

type MarketingDocumentProps = {
  title: string;
  children: ReactNode;
};

export function MarketingDocument({ title, children }: MarketingDocumentProps) {
  return (
    <div className="border-b border-stone-200 bg-white">
      <div className="mx-auto max-w-3xl px-6 py-12 sm:py-16 lg:px-8">
        <h1 className="text-3xl font-bold tracking-tight text-stone-900 sm:text-4xl">
          {title}
        </h1>
        <div className="mt-8 space-y-6 text-sm leading-relaxed text-stone-600 sm:text-base">
          {children}
        </div>
      </div>
    </div>
  );
}

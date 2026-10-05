import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useAuthUiConfig } from "../context/AuthUiConfigContext";

type AuthSplitLayoutProps = {
  image: string;
  imageAlt: string;
  panelEyebrow: string;
  panelTitle: string;
  panelCaption: string;
  children: ReactNode;
};

export function AuthSplitLayout({
  image,
  imageAlt,
  panelEyebrow,
  panelTitle,
  panelCaption,
  children,
}: AuthSplitLayoutProps) {
  const { homeHref } = useAuthUiConfig();

  return (
    <div className="grid min-h-screen lg:h-screen lg:grid-cols-2">
      <aside className="relative isolate min-h-[240px] overflow-hidden lg:h-full lg:min-h-0">
        <img
          src={image}
          alt={imageAlt}
          className="absolute inset-0 size-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-stone-950/80 via-stone-950/30 to-stone-950/10" />
        <div className="relative z-10 hidden h-full flex-col justify-end p-10 text-white lg:flex">
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-white/70">
            {panelEyebrow}
          </p>
          <h2 className="mt-3 max-w-md font-serif text-4xl leading-tight">
            {panelTitle}
          </h2>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/80">
            {panelCaption}
          </p>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col overflow-y-auto bg-background px-5 py-5 sm:px-10 lg:h-screen lg:min-h-0">
        <Link
          to={homeHref}
          className="inline-flex w-fit items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to home
        </Link>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">
          {children}
        </div>
      </div>
    </div>
  );
}

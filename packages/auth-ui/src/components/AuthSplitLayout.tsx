import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ShieldCheck } from "lucide-react";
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
  const { homeHref, layoutVariant, showBackToHome, portalLabel } =
    useAuthUiConfig();

  if (layoutVariant === "full-image") {
    return (
      <div className="relative isolate flex min-h-dvh w-full flex-col overflow-y-auto bg-[#0b1715]">
        {/* Full-bleed architectural background image */}
        <img
          src={image}
          alt={imageAlt}
          className="fixed inset-0 -z-20 size-full object-cover"
        />
        {/* Deep Forest Charcoal atmospheric scrim for crisp contrast */}
        <div
          className="fixed inset-0 -z-10 bg-gradient-to-br from-[#0b1917]/82 via-[#0f221f]/62 to-[#091312]/80"
          aria-hidden
        />
        <div
          className="fixed inset-0 -z-10 bg-[radial-gradient(circle_at_top_left,rgba(198,136,43,0.14),transparent_42%)]"
          aria-hidden
        />

        <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-6xl flex-col justify-between px-5 py-6 sm:px-8 sm:py-8 lg:flex-row lg:items-center lg:gap-12">
          {/* Left editorial brand column over full image */}
          <div className="flex flex-col justify-between lg:min-h-[540px] lg:max-w-lg lg:flex-1">
            <div className="flex items-center justify-between gap-4">
              {portalLabel ? (
                <div className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-[#0f1f1d]/75 px-3.5 py-1.5 text-white backdrop-blur-md">
                  <span className="flex size-5 items-center justify-center rounded-full bg-[#134e4a] text-[#e7ae59]">
                    <ShieldCheck className="size-3.5" aria-hidden />
                  </span>
                  <span className="text-xs font-semibold tracking-wide">
                    {portalLabel}
                  </span>
                </div>
              ) : null}

              {showBackToHome ? (
                <Link
                  to={homeHref}
                  className="inline-flex items-center gap-2 text-sm text-white/80 transition-colors hover:text-white"
                >
                  <ArrowLeft className="size-4" />
                  Back to home
                </Link>
              ) : null}
            </div>

            <div className="mt-8 hidden text-white lg:block">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#e7ae59]">
                {panelEyebrow}
              </p>
              <h2 className="mt-3 font-serif text-4xl leading-[1.15] tracking-tight text-white">
                {panelTitle}
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-white/80">
                {panelCaption}
              </p>
            </div>
          </div>

          {/* Right elevated floating auth card */}
          <div className="my-auto flex w-full justify-center py-6 lg:w-auto lg:shrink-0">
            <div className="relative w-full max-w-[440px] overflow-hidden rounded-2xl border border-white/15 bg-card/95 p-7 shadow-2xl backdrop-blur-md sm:p-9">
              <div
                className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#134e4a] via-[#134e4a] to-[#c6882b]"
                aria-hidden
              />
              {children}
            </div>
          </div>
        </div>
      </div>
    );
  }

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
        {showBackToHome ? (
          <Link
            to={homeHref}
            className="inline-flex w-fit items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </Link>
        ) : null}
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">
          {children}
        </div>
      </div>
    </div>
  );
}

const APP_NAME = "Ai PMS Admin";

export function AdminFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="shrink-0 border-t border-border bg-card/50">
      <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-1 px-6 py-4 text-center text-xs text-muted-foreground sm:flex-row sm:text-left">
        <p>
          © {year} {APP_NAME}
        </p>
        <p className="text-muted-foreground/80">Property management workspace</p>
      </div>
    </footer>
  );
}

import { Link } from "react-router-dom";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-muted/30">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="font-semibold text-foreground">PropManager</p>
            <p className="mt-2 text-sm text-muted-foreground">
              AI-enabled smart SaaS property management — tenant experience.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold">Product</p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>
                <Link to="/#features" className="hover:text-foreground">
                  Features
                </Link>
              </li>
              <li>
                <Link to="/explore" className="hover:text-foreground">
                  Explore spaces
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold">Tenant app</p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>
                <Link to="/dashboard" className="hover:text-foreground">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link to="/bookings" className="hover:text-foreground">
                  Bookings
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold">Legal</p>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>
                <span className="cursor-not-allowed">Terms</span>
              </li>
              <li>
                <span className="cursor-not-allowed">Privacy</span>
              </li>
            </ul>
          </div>
        </div>
        <p className="mt-10 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} PropManager · Attachment 2 aligned tenant capabilities
        </p>
      </div>
    </footer>
  );
}

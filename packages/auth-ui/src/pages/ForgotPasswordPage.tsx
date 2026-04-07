import { Link } from "react-router-dom";
import { Button } from "@repo/ui";
import { ArrowLeft } from "lucide-react";

export function ForgotPasswordPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm space-y-4 text-center">
        <h1 className="text-xl font-semibold text-foreground">
          Reset your password
        </h1>
        <p className="text-sm text-muted-foreground">
          Connect your IdP or Laconic SSO endpoint here (same flow as lumi-skin).
          This page is a placeholder until the backend route is available.
        </p>
        <Button variant="outline" className="w-full gap-2" asChild>
          <Link to="/login">
            <ArrowLeft className="h-4 w-4" />
            Back to sign in
          </Link>
        </Button>
      </div>
    </div>
  );
}

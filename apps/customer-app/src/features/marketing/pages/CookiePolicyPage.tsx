import { MarketingDocument } from "@customer-app/features/marketing/components/MarketingDocument";

export function CookiePolicyPage() {
  return (
    <MarketingDocument title="Cookie policy">
      <p className="text-stone-500">
        Last updated: {new Date().getFullYear()}. Summary for demos — align this text with your
        real cookie banner and analytics choices in production.
      </p>
      <h2 className="text-lg font-semibold text-stone-900">What are cookies?</h2>
      <p>
        Cookies are small text files stored on your device when you visit a site. They help the
        app remember your session, preferences, and (if enabled) understand how the product is
        used.
      </p>
      <h2 className="text-lg font-semibold text-stone-900">How we use them</h2>
      <p>
        We typically use strictly necessary cookies to keep you signed in and to protect the
        service. If your deployment enables optional analytics or marketing tools, those
        providers may set additional cookies or similar technologies according to their own
        policies and your consent settings.
      </p>
      <h2 className="text-lg font-semibold text-stone-900">Managing cookies</h2>
      <p>
        You can control cookies through your browser settings. Blocking strictly necessary
        cookies may prevent parts of the app from working correctly. Use your operator’s cookie
        banner or preference center where available.
      </p>
    </MarketingDocument>
  );
}

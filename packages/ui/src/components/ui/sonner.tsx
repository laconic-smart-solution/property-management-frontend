import type { ComponentProps } from "react";
import { Toaster as Sonner } from "sonner";

type ToasterProps = ComponentProps<typeof Sonner>;

/**
 * Sonner host for `toast` / `showToast`. Custom toast UI is unstyled at the wrapper level
 * (`toastOptions.unstyled`) so {@link CustomToast} controls layout and chrome.
 */
export function Toaster({ ...props }: ToasterProps) {
  return (
    <Sonner
      position="top-right"
      expand={false}
      closeButton={false}
      duration={5000}
      gap={8}
      visibleToasts={4}
      toastOptions={{ unstyled: true }}
      {...props}
    />
  );
}

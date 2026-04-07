import { useEffect } from "react";
import { useAuthStore } from "../store/auth.store";

/** Call once at app root so cookie session is mirrored into the zustand store. */
export function AuthHydrate() {
  const hydrate = useAuthStore((s) => s.hydrate);
  useEffect(() => {
    hydrate();
  }, [hydrate]);
  return null;
}

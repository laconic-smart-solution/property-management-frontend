import { useLayoutEffect } from "react";
import { useChatStore } from "./chat-store";

/** Clears the shared store when the active room changes (Jobonic-style). */
export function useChatRoomReset(roomId: string | undefined) {
  const clear = useChatStore((s) => s.clear);

  useLayoutEffect(() => {
    clear();
  }, [roomId, clear]);
}

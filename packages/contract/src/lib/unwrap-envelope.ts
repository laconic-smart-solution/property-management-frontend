import type { LilyFrmEnvelope } from "../types";

export function unwrapLilyFrmData<T>(payload: LilyFrmEnvelope<T>): T {
  if (!payload.success || payload.data == null) {
    throw new Error(payload.message || "Request failed");
  }
  return payload.data;
}

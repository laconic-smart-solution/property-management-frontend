import type { LilyUserDto } from "@/shared/types/lily-user.types";

export function lilyUserPrimaryLabel(u: LilyUserDto): string {
  const full = [u.firstName?.trim(), u.lastName?.trim()].filter(Boolean).join(" ").trim();
  if (full) return full;
  const uName = u.username?.trim();
  if (uName) return uName;
  const em = u.email?.trim();
  if (em) return em;
  return `User #${u.id}`;
}

export function lilyUserSubtitle(u: LilyUserDto): string | null {
  const email = u.email?.trim();
  const un = u.username?.trim();
  const bits: string[] = [];
  if (email) bits.push(email);
  if (un && un !== email) bits.push(`@${un}`);
  if (bits.length === 0) return null;
  return bits.join(" · ");
}

/** Default legal name for tax invoice buyer when linking a Lily user. */
export function lilyUserLegalName(u: LilyUserDto): string {
  return lilyUserPrimaryLabel(u);
}

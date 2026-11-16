/** Mirrors lily-backend `/api/v1/me` (MeProfileDto / MeCredentialsRequest). */

export type MeProfile = {
  id: number;
  email: string;
  username: string | null;
  firstName: string | null;
  lastName: string | null;
  eSignImageUrl?: string | null;
};

export type ChangeCredentialsRequest = {
  currentPassword: string;
  /** Omit when unchanged. */
  newEmail?: string;
  /** Omit when unchanged. */
  newUsername?: string;
};

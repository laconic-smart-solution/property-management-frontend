import axios from "axios";
import { appEnv } from "@repo/config/public-env";

/** Matches login/verify OTP token payload from SSO. */
export type SSOTokenPayload = {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  refresh_expires_in: number;
  token_type: string;
};

/**
 * Calls auth server refresh (no axios interceptors — avoids refresh loops).
 * Adjust path/body here if your backend contract differs.
 */
export async function fetchNewTokensFromRefresh(
  refreshToken: string,
): Promise<SSOTokenPayload> {
  const res = await axios.post<{ data: SSOTokenPayload }>(
    `${appEnv.authServerURL}/lcn-sso/auth/refresh?refreshToken=${refreshToken}`,
    {
      headers: {
        "Content-Type": "application/json",
        Accept: "*/*",
        "X-Application-Code": import.meta.env.VITE_APPLICATION_CODE || "",
      },
    },
  );
  const token = res.data?.data;

  return token;
}

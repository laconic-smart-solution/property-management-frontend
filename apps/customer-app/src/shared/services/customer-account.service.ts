import { customerAccountClient } from "@customer-app/shared/api/customer-account-client";
import type {
  ChangeCredentialsRequest,
  MeProfile,
} from "@customer-app/shared/types/customer-account.types";

type ApiEnvelope<T> = {
  success: boolean;
  message?: string;
  data: T;
};

export const customerAccountService = {
  getMyProfile: async (): Promise<MeProfile> => {
    const res =
      await customerAccountClient.get<ApiEnvelope<MeProfile>>("/me/profile");
    return res.data.data;
  },

  changeCredentials: async (
    body: ChangeCredentialsRequest,
  ): Promise<MeProfile> => {
    const res = await customerAccountClient.put<ApiEnvelope<MeProfile>>(
      "/me/credentials",
      body,
    );
    return res.data.data;
  },

  updateESignImage: async (eSignImageUrl: string): Promise<MeProfile> => {
    const res = await customerAccountClient.put<ApiEnvelope<MeProfile>>(
      "/me/e-sign-image",
      { eSignImageUrl },
    );
    return res.data.data;
  },
};

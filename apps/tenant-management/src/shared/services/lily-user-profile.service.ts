import { lilyClient } from "@tenant-management/shared/api/lily-client";
import type { TnntPageMeta } from "@tenant-management/shared/types/tnnt-api.types";
import type {
  LilyUserProfileDto,
  LilyUserProfileUpdateRequest,
} from "@tenant-management/shared/types/lily-user.types";

type LilyApiEnvelope<T> = {
  success: boolean;
  code: number;
  message: string;
  data: T;
  meta?: TnntPageMeta;
};

export const lilyUserProfileService = {
  getByUserId: async (userId: number): Promise<LilyUserProfileDto> => {
    const res = await lilyClient.get<LilyApiEnvelope<LilyUserProfileDto>>(
      `/user-profiles/by-user/${userId}`,
    );
    return res.data.data;
  },

  updateByUserId: async (
    userId: number,
    body: LilyUserProfileUpdateRequest,
  ): Promise<LilyUserProfileDto> => {
    const res = await lilyClient.put<LilyApiEnvelope<LilyUserProfileDto>>(
      `/user-profiles/by-user/${userId}`,
      body,
    );
    return res.data.data;
  },
};

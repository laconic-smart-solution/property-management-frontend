import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { showToast } from "@repo/ui";
import { commKeys } from "@communication-notification/shared/queries/comm.query-keys";
import { commAnnouncementService } from "@communication-notification/shared/services/comm-announcement.service";
import type {
  AnnouncementPageRequest,
  CreateAnnouncementRequest,
  UpdateAnnouncementRequest,
} from "@communication-notification/shared/types/comm-api.types";

export function useCommAnnouncementsPage(body: AnnouncementPageRequest) {
  return useQuery({
    queryKey: commKeys.announcements.page(JSON.stringify(body)),
    queryFn: () => commAnnouncementService.page(body),
    placeholderData: keepPreviousData,
  });
}

export function useCreateCommAnnouncement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateAnnouncementRequest) => commAnnouncementService.create(body),
    onSuccess: (row) => {
      void qc.invalidateQueries({ queryKey: commKeys.announcements.all() });
      showToast.success({
        title: row.status === "DRAFT" ? "Draft saved" : "Announcement published",
        description:
          row.status === "DRAFT"
            ? "You can publish this later."
            : `"${row.title}" is now live.`,
      });
    },
  });
}

export function useUpdateCommAnnouncement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: UpdateAnnouncementRequest }) =>
      commAnnouncementService.update(id, body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: commKeys.announcements.all() });
      showToast.success({ title: "Announcement updated" });
    },
  });
}

export function useDeleteCommAnnouncement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => commAnnouncementService.delete(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: commKeys.announcements.all() });
      showToast.success({ title: "Announcement deleted" });
    },
  });
}

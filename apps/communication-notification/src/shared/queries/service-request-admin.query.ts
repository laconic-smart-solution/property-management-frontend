import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { showToast } from "@repo/ui";
import {
  serviceRequestAdminService,
  type AdminServiceRequest,
} from "@communication-notification/shared/services/service-request-admin.service";

export const SERVICE_REQUESTS_QUERY_KEY = ["comm", "service-requests"] as const;
const SERVICE_REQUESTS_KEY = SERVICE_REQUESTS_QUERY_KEY;

export function useAdminServiceRequests() {
  return useQuery({
    queryKey: [...SERVICE_REQUESTS_KEY, "admin"],
    queryFn: () => serviceRequestAdminService.listAll(),
    staleTime: 10_000,
  });
}

function useAdminServiceRequestAction(
  action: (requestId: number, body?: { amount: number; note?: string }) => Promise<AdminServiceRequest>,
  success: string,
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { requestId: number; body?: { amount: number; note?: string } }) =>
      action(vars.requestId, vars.body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: SERVICE_REQUESTS_KEY });
      showToast.success({ title: success });
    },
    onError: (error: unknown) => {
      showToast.error({
        title: "Action failed",
        description: error instanceof Error ? error.message : "Please try again.",
      });
    },
  });
}

export function useSendServiceRequestOffer() {
  return useAdminServiceRequestAction(
    (requestId, body) => serviceRequestAdminService.offer(requestId, body!),
    "Offer sent to customer",
  );
}

export function useDeclineServiceRequest() {
  return useAdminServiceRequestAction(
    (requestId) => serviceRequestAdminService.decline(requestId),
    "Request declined",
  );
}

export function useStartServiceRequest() {
  return useAdminServiceRequestAction(
    (requestId) => serviceRequestAdminService.start(requestId),
    "Work started",
  );
}

export function useCompleteServiceRequest() {
  return useAdminServiceRequestAction(
    (requestId) => serviceRequestAdminService.markDone(requestId),
    "Request marked done",
  );
}

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { showToast } from "@repo/ui";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";
import { customerServiceRequestService } from "@customer-app/shared/services/customer-service-request.service";
import type {
  CreateServiceRequestInput,
  ServiceRequest,
  ServiceRequestSourceType,
} from "@customer-app/shared/types/customer-service-request.types";

export function useMyServiceRequests(source?: {
  sourceType: ServiceRequestSourceType;
  sourceId: number;
}) {
  return useQuery({
    queryKey: customerKeys.serviceRequests.mine(source),
    queryFn: () => customerServiceRequestService.listMine(source),
    staleTime: 15_000,
  });
}

/** Refreshes the request list and the support chat history, since each change posts a card into chat. */
function useInvalidateServiceRequests() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: customerKeys.serviceRequests.all() }),
      qc.invalidateQueries({ queryKey: customerKeys.supportChats.all() }),
    ]);
}

export function useCreateServiceRequest() {
  const invalidate = useInvalidateServiceRequests();
  return useMutation({
    mutationFn: (body: CreateServiceRequestInput) =>
      customerServiceRequestService.create(body),
    onSuccess: () => {
      void invalidate();
      showToast.success({
        title: "Request sent",
        description: "The property team will reply in your messages.",
      });
    },
    onError: (error: unknown) => {
      showToast.error({
        title: "Could not send request",
        description: error instanceof Error ? error.message : "Please try again.",
      });
    },
  });
}

function useServiceRequestAction(
  action: (id: number) => Promise<ServiceRequest>,
  success: { title: string; description?: string },
) {
  const invalidate = useInvalidateServiceRequests();
  return useMutation({
    mutationFn: (id: number) => action(id),
    onSuccess: () => {
      void invalidate();
      showToast.success(success);
    },
    onError: (error: unknown) => {
      showToast.error({
        title: "Action failed",
        description: error instanceof Error ? error.message : "Please try again.",
      });
    },
  });
}

export function useAcceptServiceRequest() {
  return useServiceRequestAction(customerServiceRequestService.accept, {
    title: "Offer accepted",
    description: "An invoice has been created. You can pay it in Invoices.",
  });
}

export function useCancelServiceRequest() {
  return useServiceRequestAction(customerServiceRequestService.cancel, {
    title: "Request cancelled",
  });
}

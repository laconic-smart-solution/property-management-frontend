import { useMutation } from "@tanstack/react-query";
import { showToast } from "@repo/ui";
import { customerAssistantService } from "@customer-app/shared/services/customer-assistant.service";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";
import type {
  CustomerAssistantRequest,
  CustomerAssistantType,
} from "@customer-app/shared/types/customer-assistant.types";

type AskCustomerAssistantPayload = CustomerAssistantRequest & {
  assistant: CustomerAssistantType;
};

export function useAskCustomerAssistant() {
  return useMutation({
    mutationKey: customerKeys.assistant.ask(),
    mutationFn: (payload: AskCustomerAssistantPayload) => {
      if (payload.assistant === "property") {
        return customerAssistantService.askPropertyAssistant({
          question: payload.question,
        });
      }

      return customerAssistantService.askBookingAssistant({
        question: payload.question,
      });
    },
    onError: (error: unknown) => {
      const message =
        error instanceof Error ? error.message : "Could not reach booking assistant.";
      showToast.error({
        title: "AI assistant unavailable",
        description: message,
      });
    },
  });
}

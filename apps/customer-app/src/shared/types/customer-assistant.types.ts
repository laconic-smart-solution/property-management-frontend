export type CustomerAssistantRequest = {
  question: string;
};

export type CustomerAssistantType = "booking" | "property";

type CustomerAssistantResponseBase = {
  answer: string;
  intent: string;
  confidence: string;
  nextActions: string[];
};

export type BookingAssistantResponse = CustomerAssistantResponseBase & {
  relatedBookingReferences: string[];
};

export type PropertyAssistantResponse = CustomerAssistantResponseBase & {
  relatedUnitCodes: string[];
};

export type CustomerAssistantResponse = BookingAssistantResponse | PropertyAssistantResponse;

export type CustomerAssistantEnvelope = {
  success: boolean;
  code: number;
  message: string;
  data: CustomerAssistantResponse;
  meta: unknown;
};

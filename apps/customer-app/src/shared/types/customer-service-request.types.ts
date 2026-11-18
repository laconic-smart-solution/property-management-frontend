/** Mirrors lily-backend `/api/v1/service-requests` (ServiceRequestDto). */

export type ServiceRequestSourceType = "CUSTOMER_BOOKING" | "RENTAL_CONTRACT";

export type ServiceRequestStatus =
  | "REQUESTED"
  | "OFFERED"
  | "AWAITING_PAYMENT"
  | "IN_PROGRESS"
  | "DONE"
  | "CANCELLED"
  | "DECLINED";

export type ServiceRequestOfferStatus = "PENDING" | "ACCEPTED" | "SUPERSEDED" | "EXPIRED";

export type ServiceRequestOffer = {
  id: number;
  amount: number;
  note: string | null;
  status: ServiceRequestOfferStatus;
  expiresAt: string;
  createdAt: string | null;
};

export type ServiceRequest = {
  id: number;
  sourceType: ServiceRequestSourceType;
  sourceId: number;
  customerUserId: number;
  description: string | null;
  status: ServiceRequestStatus;
  currentOfferId: number | null;
  invoiceId: number | null;
  invoiceStatus: string | null;
  paid: boolean;
  createdAt: string | null;
  acceptedAt: string | null;
  offers: ServiceRequestOffer[];
};

export type CreateServiceRequestInput = {
  sourceType: ServiceRequestSourceType;
  sourceId: number;
  description: string;
};

export type CustomerInvoiceStatus = "PENDING" | "PAID" | "CANCELLED";

export type CustomerInvoice = {
  id: number;
  createdAt?: string;
  updatedAt?: string;
  invoiceNumber?: string;
  bookingId?: number;
  bookingReference?: string;
  authServerUserId?: string;
  unitRef?: string;
  bookingDate?: string;
  amount?: number;
  currencyCode?: string;
  status?: CustomerInvoiceStatus;
  payniTransactionId?: string;
  payniRedirectUrl?: string;
  paidAt?: string;
  invoicePdfUrl?: string;
};

export type CustomerInvoiceCheckoutResponse = {
  transactionId: string;
  redirectUrl: string;
};

export type InvoiceApiEnvelope<T> = {
  success: boolean;
  message?: string;
  data: T;
  meta?: unknown;
};

export type CustomerInvoiceStatus = "PENDING" | "PAID" | "CANCELLED";

export type CustomerInvoice = {
  id: number;
  createdAt: string;
  updatedAt: string;
  invoiceNumber: string;
  bookingId: number;
  bookingReference: string;
  authServerUserId: string;
  unitRef: string;
  bookingDate: string;
  amount: number;
  currencyCode: string;
  status: CustomerInvoiceStatus;
  paymentProvider: string;
  payniTransactionId: string;
  payniRedirectUrl: string;
  paidAt: string | null;
  invoicePdfUrl: string;
};

export type CustomerPaymentReceipt = {
  id: number;
  createdAt: string;
  updatedAt: string;
  invoiceNumber: string;
  bookingId: number;
  bookingReference: string;
  authServerUserId: string;
  unitRef: string;
  bookingDate: string;
  amount: number;
  currencyCode: string;
  status: CustomerInvoiceStatus;
  paymentProvider: string;
  paidAt: string | null;
  invoicePdfUrl: string;
  receiptPdfUrl: string;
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

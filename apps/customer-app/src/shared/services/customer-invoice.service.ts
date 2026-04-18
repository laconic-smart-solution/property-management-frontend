import axios from "axios";
import { customerInvoiceClient } from "@customer-app/shared/api/customer-invoice-client";
import type {
  CustomerInvoice,
  CustomerInvoiceCheckoutResponse,
  CustomerPaymentReceipt,
  CustomerInvoiceStatus,
  InvoiceApiEnvelope,
} from "@customer-app/shared/types/customer-invoice.types";

export const customerInvoiceService = {
  getMineByBookingId: async (
    bookingId: number,
  ): Promise<CustomerInvoice | undefined> => {
    try {
      const res = await customerInvoiceClient.get<InvoiceApiEnvelope<CustomerInvoice>>(
        `/invoices/my/booking/${bookingId}`,
      );
      return res.data.data;
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        return undefined;
      }
      throw error;
    }
  },

  getMyReceiptByBookingId: async (
    bookingId: number,
  ): Promise<CustomerPaymentReceipt | undefined> => {
    try {
      const res = await customerInvoiceClient.get<InvoiceApiEnvelope<CustomerPaymentReceipt>>(
        `/receipts/my/booking/${bookingId}`,
      );
      return res.data.data;
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        return undefined;
      }
      throw error;
    }
  },

  checkoutMine: async (
    invoiceId: number,
  ): Promise<CustomerInvoiceCheckoutResponse> => {
    const res = await customerInvoiceClient.patch<
      InvoiceApiEnvelope<CustomerInvoiceCheckoutResponse>
    >(`/invoices/my/${invoiceId}/checkout`);
    return res.data.data;
  },

  /** Admin-style status patch (`PATCH /invoices/{id}/status`). */
  updateInvoiceStatus: async (
    invoiceId: number,
    status: CustomerInvoiceStatus,
  ): Promise<CustomerInvoice> => {
    const res = await customerInvoiceClient.patch<
      InvoiceApiEnvelope<CustomerInvoice>
    >(`/invoices/${invoiceId}/status`, { status });
    return res.data.data;
  },
};

import { z } from "zod";

export const unitHoldingDepositRequestSchema = z
  .object({
    holdStartDate: z.string().min(1, "Hold start date is required"),
    holdEndDate: z.string().min(1, "Hold end date is required"),
    depositAmount: z
      .number({ message: "Deposit amount is required" })
      .positive("Deposit amount must be greater than zero"),
    paymentMethod: z.enum(["CASH", "BANK_TRANSFER", "OTHER"]),
    paymentDate: z.string().optional(),
    bankTransferReference: z.string().optional(),
    customerFullName: z.string().min(1, "Full name is required"),
    customerEmail: z.string().email("Enter a valid email"),
    customerPhone: z.string().optional(),
    applyOnSign: z.enum([
      "FIRST_MONTH_RENT",
      "SECURITY_DEPOSIT",
      "FULL_REFUND",
      "OTHER",
    ]),
  })
  .superRefine((data, ctx) => {
    if (data.holdEndDate < data.holdStartDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Hold end date must be on or after the start date",
        path: ["holdEndDate"],
      });
    }
    if (
      data.paymentMethod === "BANK_TRANSFER" &&
      !(data.bankTransferReference?.trim())
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Transfer reference is required for bank transfer",
        path: ["bankTransferReference"],
      });
    }
  });

export type UnitHoldingDepositRequestFormValues = z.infer<
  typeof unitHoldingDepositRequestSchema
>;

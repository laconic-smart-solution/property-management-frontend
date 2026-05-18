import { z } from "zod";
import { zFieldNumber } from "@property-management/lib/zod-numeric";

const optionalNumberField = z
  .string()
  .trim()
  .optional()
  .refine((v) => v == null || v === "" || (Number.isFinite(Number(v)) && Number(v) >= 0), {
    message: "Must be a number >= 0",
  })
  .transform((v) => (v == null || v === "" ? undefined : Number(v)));

const optionalPromoHourField = z
  .string()
  .trim()
  .optional()
  .refine((v) => v == null || v === "" || (Number.isFinite(Number(v)) && Number(v) >= 0), {
    message: "Must be a number >= 0",
  })
  .transform((v) => (v == null || v === "" ? undefined : Number(v)));

export const unitFormSchema = z.object({
  code: z.string().trim().min(1, "Code is required"),
  name: z.string().trim().min(1, "Name is required"),
  unitTypeId: z.coerce.number().int().positive("Unit type is required"),
  capacity: zFieldNumber(0),
  totalAreaSqm: zFieldNumber(0),
  pricePerHour: zFieldNumber(0),
  /** Empty or omitted means no promo rate. */
  promoPricePerHour: optionalPromoHourField,
  minimumReservationTimeHours: optionalNumberField,
  availableFromTime: z.string().trim().optional(),
  availableToTime: z.string().trim().optional(),
  /** Mutually exclusive booking mode; mapped to API `bookable` / `rentable`. */
  usageMode: z.enum(["bookable", "rentable"]),
  pricePerMonth: optionalNumberField,
  pricePerYear: optionalNumberField,
  depositPricePerDay: optionalNumberField,
  facility: z.boolean(),
  /** When true, bookings await admin approval. When false, bookings auto-approve and trigger tax invoice (customer profile must be complete). */
  needApproval: z.boolean(),
  status: z.enum(["AVAILABLE", "ON_HOLD", "OCCUPIED", "MAINTENANCE", "DISABLED"]),
});

export type UnitFormValues = z.infer<typeof unitFormSchema>;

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

const dayPassPriceField = z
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
  bookable: z.boolean(),
  rentable: z.boolean(),
  virtualOffice: z.boolean(),
  virtualOfficeMaxSlots: z
    .string()
    .trim()
    .optional()
    .refine((v) => v == null || v === "" || (Number.isFinite(Number(v)) && Number(v) >= 1), {
      message: "Must be an integer >= 1",
    })
    .transform((v) => (v == null || v === "" ? undefined : Number(v))),
  pricePerMonth: optionalNumberField,
  pricePerYear: optionalNumberField,
  pricePerDay: optionalNumberField,
  depositPricePerDay: optionalNumberField,
  facility: z.boolean(),
  /** When true, bookings await admin approval. When false, bookings auto-approve and trigger tax invoice (customer profile must be complete). */
  needApproval: z.boolean(),
  isDayPass: z.boolean(),
  /** Existing package row ids (kept so updates don't create duplicates). */
  standardDayPassPackageId: z.number().int().positive().optional().nullable(),
  extendedDayPassPackageId: z.number().int().positive().optional().nullable(),
  standardDayPassStartTime: z.string().trim().optional(),
  standardDayPassEndTime: z.string().trim().optional(),
  standardDayPassPrice: dayPassPriceField,
  extendedDayPassStartTime: z.string().trim().optional(),
  extendedDayPassEndTime: z.string().trim().optional(),
  extendedDayPassPrice: dayPassPriceField,
  status: z.enum(["AVAILABLE", "ON_HOLD", "OCCUPIED", "MAINTENANCE", "DISABLED"]),
});

export type UnitFormValues = z.infer<typeof unitFormSchema>;

export const unitFormSchemaWithVirtualOffice = unitFormSchema.superRefine((data, ctx) => {
  if (data.rentable && data.virtualOffice) {
    if (data.virtualOfficeMaxSlots == null || data.virtualOfficeMaxSlots < 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Maximum slots is required for virtual office units",
        path: ["virtualOfficeMaxSlots"],
      });
    }
  }
  if (data.isDayPass) {
    if (data.standardDayPassPrice == null || data.standardDayPassPrice < 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Standard Day Pass price is required",
        path: ["standardDayPassPrice"],
      });
    }
    if (data.extendedDayPassPrice == null || data.extendedDayPassPrice < 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Extended Day Pass price is required",
        path: ["extendedDayPassPrice"],
      });
    }
    if (!data.standardDayPassStartTime?.trim() || !data.standardDayPassEndTime?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Standard Day Pass times are required",
        path: ["standardDayPassStartTime"],
      });
    }
    if (!data.extendedDayPassStartTime?.trim() || !data.extendedDayPassEndTime?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Extended Day Pass times are required",
        path: ["extendedDayPassStartTime"],
      });
    }
  }
});

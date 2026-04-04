import { z } from "zod";
import { zFieldNumber } from "@property-management/lib/zod-numeric";

export const buildingFormSchema = z.object({
  code: z.string().trim().min(1, "Code is required"),
  name: z.string().trim().min(1, "Name is required"),
  addressLine1: z.string().trim().min(1, "Address is required"),
  addressLine2: z.string().trim().optional(),
  totalFloors: zFieldNumber(1, "At least one floor"),
  totalAreaSqm: zFieldNumber(0),
  status: z.enum(["ACTIVE", "CLOSED"]),
});

export type BuildingFormValues = z.infer<typeof buildingFormSchema>;

import { z } from "zod";
import { zFieldNumber } from "@property-management/lib/zod-numeric";

export const floorFormSchema = z.object({
  floorNumber: zFieldNumber(0),
  displayName: z.string().trim().min(1, "Display name is required"),
  totalAreaSqm: zFieldNumber(0),
  width: zFieldNumber(0),
  length: zFieldNumber(0),
  status: z.enum(["ACTIVE", "RESTRICTED", "CLOSED"]),
});

export type FloorFormValues = z.infer<typeof floorFormSchema>;

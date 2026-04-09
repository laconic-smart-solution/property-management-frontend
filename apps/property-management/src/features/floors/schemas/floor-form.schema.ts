import { z } from "zod";
import { zFieldNumber } from "@property-management/lib/zod-numeric";

function roundAreaSqm(n: number): number {
  return Math.round(n * 1000) / 1000;
}

export const floorFormSchema = z
  .object({
    floorNumber: zFieldNumber(0),
    displayName: z.string().trim().min(1, "Display name is required"),
    width: zFieldNumber(0),
    length: zFieldNumber(0),
    status: z.enum(["ACTIVE", "RESTRICTED", "CLOSED"]),
  })
  .refine((data) => data.width > 0 && data.length > 0, {
    message: "Width and length must be greater than zero.",
    path: ["width"],
  })
  .transform((data) => ({
    ...data,
    totalAreaSqm: roundAreaSqm(data.width * data.length),
  }));

export type FloorFormValues = z.infer<typeof floorFormSchema>;

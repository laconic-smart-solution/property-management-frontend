import { z } from "zod";

export const occupancyFormSchema = z.object({
  unitId: z.number({ error: "Unit ID must be a number" }).min(1, "Unit ID is required"),
  contractId: z.number().optional(),
  occupancyType: z.enum(["LEASE", "RESERVATION"]),
  moveInDate: z.string().min(1, "Move-in date is required"),
  moveOutDate: z.string().optional(),
  status: z.enum(["ACTIVE", "ENDED", "CANCELLED"]),
});

export type OccupancyFormValues = z.infer<typeof occupancyFormSchema>;

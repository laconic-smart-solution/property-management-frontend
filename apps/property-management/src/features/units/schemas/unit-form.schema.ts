import { z } from "zod";
import { zFieldNumber } from "@property-management/lib/zod-numeric";

export const unitFormSchema = z.object({
  code: z.string().trim().min(1, "Code is required"),
  name: z.string().trim().min(1, "Name is required"),
  type: z.enum([
    "HOT_DESK",
    "DEDICATED_DESK",
    "MEETING_ROOM",
    "PRIVATE_OFFICE",
    "EVENT_SPACE",
    "PHONE_BOOTH",
  ]),
  category: z.enum(["WORK", "MEETING", "EVENT", "SUPPORT"]),
  capacity: zFieldNumber(0),
  totalAreaSqm: zFieldNumber(0),
  reservable: z.boolean(),
  bookable: z.boolean(),
  needApproval: z.boolean(),
  status: z.enum(["AVAILABLE", "MAINTENANCE", "DISABLED"]),
});

export type UnitFormValues = z.infer<typeof unitFormSchema>;

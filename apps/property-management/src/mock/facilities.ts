import type { Facility } from "@property-management/types/erd";
import { FacilityType } from "@property-management/types/erd";

export const facilities: Facility[] = [
  { id: "fac-siam-1", project_id: "prj-siam", name: "Sky Gym", type: FacilityType.GYM },
  { id: "fac-siam-2", project_id: "prj-siam", name: "Basement Parking", type: FacilityType.PARKING },
  { id: "fac-siam-3", project_id: "prj-siam", name: "Boardroom A", type: FacilityType.MEETING_ROOM },
  { id: "fac-nim-1", project_id: "prj-nimman", name: "Rooftop Pool", type: FacilityType.POOL },
  { id: "fac-nim-2", project_id: "prj-nimman", name: "Visitor Parking", type: FacilityType.PARKING },
  { id: "fac-mar-1", project_id: "prj-marina", name: "Marina Gym", type: FacilityType.GYM },
  { id: "fac-mar-2", project_id: "prj-marina", name: "Harbour Meeting Suite", type: FacilityType.MEETING_ROOM },
  { id: "fac-mar-3", project_id: "prj-marina", name: "EV Parking", type: FacilityType.PARKING },
  { id: "fac-mar-4", project_id: "prj-marina", name: "Lap Pool", type: FacilityType.POOL },
];

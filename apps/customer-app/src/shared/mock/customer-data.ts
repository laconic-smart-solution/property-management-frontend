/** Dummy data for the customer app (replace with API later). */

export const MOCK_USER = {
  firstName: "Sarah",
  lastName: "Kim",
  email: "sarah.kim@email.com",
  memberSince: "Jan 2025",
  initials: "SK",
} as const;

export type BookingStatus =
  | "confirmed"
  | "pending"
  | "completed"
  | "cancelled";

export type MockBooking = {
  id: string;
  dateLabel: string;
  startTime: string;
  endTime: string;
  unitName: string;
  unitType: string;
  projectName: string;
  floorLabel: string;
  status: BookingStatus;
  totalThb: number;
};

export const MOCK_UPCOMING_BOOKINGS: MockBooking[] = [
  {
    id: "bk-1",
    dateLabel: "Tue, 8 Apr 2026",
    startTime: "9:00 AM",
    endTime: "5:00 PM",
    unitName: "Meeting Room Alpha",
    unitType: "Meeting Room",
    projectName: "Siam Square Hub",
    floorLabel: "Floor 3",
    status: "confirmed",
    totalThb: 1650,
  },
  {
    id: "bk-2",
    dateLabel: "Wed, 9 Apr 2026",
    startTime: "10:00 AM",
    endTime: "2:00 PM",
    unitName: "Hot Desk Zone A",
    unitType: "Hot Desk",
    projectName: "Silom Creative Space",
    floorLabel: "Floor 1",
    status: "pending",
    totalThb: 400,
  },
  {
    id: "bk-3",
    dateLabel: "Fri, 11 Apr 2026",
    startTime: "1:00 PM",
    endTime: "4:00 PM",
    unitName: "Phone Booth 2",
    unitType: "Phone Booth",
    projectName: "Ari Workspace Tower",
    floorLabel: "Floor 5",
    status: "confirmed",
    totalThb: 300,
  },
];

export const MOCK_TODAY_BOOKING = MOCK_UPCOMING_BOOKINGS[0];

export const MOCK_ANNOUNCEMENTS = [
  {
    id: "a1",
    title: "Lobby renovation this weekend",
    preview: "Please use the side entrance on Saturday…",
    datePosted: "6 Apr 2026",
  },
  {
    id: "a2",
    title: "New coffee partner at Siam Square Hub",
    preview: "Enjoy 10% off with your member card…",
    datePosted: "4 Apr 2026",
  },
] as const;

export const MOCK_UNREAD_NOTIFICATIONS = 4;

export type ExploreUnit = {
  id: string;
  name: string;
  projectName: string;
  floorLabel: string;
  type: string;
  capacity: number;
  areaSqm: number;
  availability: "available" | "limited" | "unavailable";
  hourlyThb: number;
};

export const MOCK_EXPLORE_UNITS: ExploreUnit[] = Array.from({ length: 18 }).map((_, i) => {
  const types = [
    "Hot Desk",
    "Dedicated Desk",
    "Meeting Room",
    "Private Office",
    "Event Space",
    "Phone Booth",
  ] as const;
  const projects = ["Siam Square Hub", "Silom Creative Space", "Ari Workspace Tower"] as const;
  const type = types[i % types.length];
  const project = projects[i % projects.length];
  const avail = (["available", "available", "limited", "unavailable"] as const)[i % 4];
  return {
    id: `unit-${i + 1}`,
    name: `${type.split(" ")[0]} ${String.fromCharCode(65 + (i % 26))}${i + 1}`,
    projectName: project,
    floorLabel: `Floor ${(i % 8) + 1}`,
    type,
    capacity: [1, 2, 4, 8, 12, 20][i % 6],
    areaSqm: 8 + (i % 12) * 2,
    availability: avail === "unavailable" && i > 15 ? "limited" : avail,
    hourlyThb: 150 + i * 25,
  };
});

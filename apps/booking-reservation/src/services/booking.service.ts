import {
  blackoutsMock,
  facilityReservationsMock,
  guestsMock,
  ratesMock,
  reservationsMock,
} from "../mock/data";
import type {
  Blackout,
  FacilityReservation,
  FacilityReservationStatus,
  Guest,
  Rate,
  Reservation,
  ReservationStatus,
} from "../types/booking";

const delay = (ms = 150) => new Promise((resolve) => setTimeout(resolve, ms));

const db = {
  reservations: [...reservationsMock],
  rates: [...ratesMock],
  blackouts: [...blackoutsMock],
  facilities: [...facilityReservationsMock],
  guests: [...guestsMock],
};

export const bookingService = {
  async listReservations(): Promise<Reservation[]> {
    await delay();
    return db.reservations;
  },
  async getReservation(id: string): Promise<Reservation | undefined> {
    await delay();
    return db.reservations.find((x) => x.id === id);
  },
  async updateReservationStatus(id: string, status: ReservationStatus): Promise<Reservation | undefined> {
    await delay();
    const idx = db.reservations.findIndex((x) => x.id === id);
    if (idx < 0) return undefined;
    const next = { ...db.reservations[idx]!, status };
    db.reservations[idx] = next;
    return next;
  },
  async listGuestsByReservation(reservationId: string): Promise<Guest[]> {
    await delay();
    return db.guests.filter((x) => x.reservation_id === reservationId);
  },
  async listRates(): Promise<Rate[]> {
    await delay();
    return db.rates;
  },
  async listBlackouts(): Promise<Blackout[]> {
    await delay();
    return db.blackouts;
  },
  async listFacilityReservations(): Promise<FacilityReservation[]> {
    await delay();
    return db.facilities;
  },
  async updateFacilityReservationStatus(
    id: string,
    status: FacilityReservationStatus,
  ): Promise<FacilityReservation | undefined> {
    await delay();
    const idx = db.facilities.findIndex((x) => x.id === id);
    if (idx < 0) return undefined;
    const next = { ...db.facilities[idx]!, status };
    db.facilities[idx] = next;
    return next;
  },
};

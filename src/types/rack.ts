import type { RoomStatus } from "@/types/rooms";

export interface RackActiveStay {
  id: number;
  code: string;
  guestFullName: string;
  guestDocument: string;
  checkInAt: string;
  expectedCheckOut: string;
  totalAmount: number;
  totalPaid: number;
  pendingBalance: number;
  extraChargesCount: number;
}

export interface RackUpcomingBooking {
  id: number;
  code: string;
  status: string;
  origin: string;
  guestFullName: string;
  guestDocument: string;
  checkInDate: string;
  checkOutDate: string;
  totalPrice: number;
  depositPaid: number;
}

export interface SerializedRackRoom {
  id: number;
  number: string;
  status: RoomStatus;
  notes: string | null;
  floorId: number;
  floorNumber: number;
  floorName: string;
  roomTypeName: string;
  basePrice: number;
  hourlyPrice: number | null;
  maxGuests: number;
  activeStay: RackActiveStay | null;
  upcomingBooking: RackUpcomingBooking | null;
}

export interface SerializedRackFloor {
  id: number;
  number: number;
  name: string;
}

export interface RackCashSummary {
  isOpen: boolean;
  shiftId: number | null;
  openedByName: string | null;
  expectedCash: number;
  totalCollected: number;
}

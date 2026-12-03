import type { DocumentType } from "./models";

export interface PublicHotelInfo {
  name: string;
  description: string | null;
  address: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  checkInTime: string;
  checkOutTime: string;
  ruc: string | null;
  logoUrl: string | null;
}

export interface PublicRoomTypeItem {
  id: number;
  name: string;
  description: string | null;
  basePrice: number;
  hourlyPrice: number | null;
  maxGuests: number;
  amenities: string[];
  images: string[];
  totalOperationalRooms: number;
}

export interface PublicAvailabilityMap {
  [roomTypeId: number]: {
    availableCount: number;
    firstAvailableRoomId: number | null;
  };
}

export interface PublicBookingConfirmation {
  code: string;
  roomTypeName: string;
  roomNumber: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  totalPrice: number;
  guestFullName: string;
}

export type PublicDocumentType = DocumentType;

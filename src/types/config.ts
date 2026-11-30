import type { ReceiptType } from "./models";

export interface SerializedHotelConfig {
  id: number;
  name: string;
  description: string | null;
  ruc: string | null;
  address: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  checkInTime: string;
  checkOutTime: string;
  logoUrl: string | null;
  updatedAt: string;
}

export interface SerializedReceiptSeries {
  id: number;
  receiptType: ReceiptType;
  series: string;
  currentNumber: number;
  updatedAt: string;
}

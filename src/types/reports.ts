export interface PaymentMethodSummary {
  method: "CASH" | "YAPE" | "PLIN" | "CARD" | "TRANSFER";
  label: string;
  amount: number;
  count: number;
  percentage: number;
}

export interface ReceiptTypeSummary {
  receiptType: "TICKET" | "BOLETA" | "FACTURA";
  label: string;
  amount: number;
  count: number;
}

export interface RoomTypeRevenueItem {
  roomTypeName: string;
  staysCount: number;
  revenue: number;
  percentage: number;
}

export interface TopProductItem {
  name: string;
  quantity: number;
  revenue: number;
}

export interface ShiftReportItem {
  id: number;
  userName: string;
  userUsername: string;
  status: "OPEN" | "CLOSED";
  openedAt: string;
  closedAt: string | null;
  initialCash: number;
  expectedCash: number;
  actualCash: number | null;
  difference: number | null;
  totalCollected: number;
  paymentsCount: number;
}

export interface DailyRevenueItem {
  dateKey: string;
  label: string;
  amount: number;
  count: number;
}

export interface ReportsData {
  fromDate: string; // YYYY-MM-DD
  toDate: string; // YYYY-MM-DD
  preset: string;
  kpis: {
    totalRevenue: number;
    paymentsCount: number;
    averageTicket: number;
    staysCount: number;
    bookingsCount: number;
    webBookingsCount: number;
    cancelledBookingsCount: number;
    extrasRevenue: number;
    currentOccupancyRate: number;
    occupiedRooms: number;
    totalRooms: number;
    totalShiftDifference: number;
  };
  byPaymentMethod: PaymentMethodSummary[];
  byReceiptType: ReceiptTypeSummary[];
  byRoomType: RoomTypeRevenueItem[];
  topProducts: TopProductItem[];
  dailyRevenue: DailyRevenueItem[];
  shifts: ShiftReportItem[];
}

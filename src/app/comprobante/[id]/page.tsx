import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import PrintableReceipt, {
  type PrintableReceiptData,
} from "@/components/receipts/PrintableReceipt";

interface ComprobantePageProps {
  params: Promise<{ id: string }>;
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export default async function ComprobantePage(props: ComprobantePageProps) {
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const { id } = await props.params;
  const paymentId = Number(id);
  if (!paymentId || Number.isNaN(paymentId)) {
    notFound();
  }

  const [payment, hotelConfig] = await Promise.all([
    prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        cashShift: {
          include: { user: { select: { name: true } } },
        },
        booking: {
          include: {
            guest: true,
            room: { include: { roomType: true } },
          },
        },
        stay: {
          include: {
            primaryGuest: true,
            room: { include: { roomType: true } },
            extraCharges: {
              orderBy: { createdAt: "asc" },
            },
          },
        },
      },
    }),
    prisma.hotelConfig.findFirst({ orderBy: { id: "asc" } }),
  ]);

  if (!payment) {
    notFound();
  }

  const stay = payment.stay;
  const booking = payment.booking;
  const guest = stay?.primaryGuest ?? booking?.guest ?? null;

  let context: PrintableReceiptData["context"] = {
    kind: "OTHER",
    code: null,
    roomNumber: null,
    roomTypeName: null,
    startDate: null,
    endDate: null,
    totalContextAmount: null,
    paidContextAmount: null,
    pendingBalance: null,
    roomCost: null,
    discount: null,
    extraCharges: [],
  };

  if (stay) {
    const totalAmt = roundMoney(Number(stay.totalAmount));
    const paidAmt = roundMoney(Number(stay.paidAmount));
    context = {
      kind: "STAY",
      code: stay.code,
      roomNumber: stay.room.number,
      roomTypeName: stay.room.roomType.name,
      startDate: stay.checkInAt.toISOString(),
      endDate: (stay.actualCheckOut ?? stay.expectedCheckOut).toISOString(),
      totalContextAmount: totalAmt,
      paidContextAmount: paidAmt,
      pendingBalance: roundMoney(Math.max(0, totalAmt - paidAmt)),
      roomCost: Number(stay.totalRoomCost),
      discount: Number(stay.discount),
      extraCharges: stay.extraCharges.map((ec) => ({
        concept: ec.concept,
        quantity: ec.quantity,
        unitPrice: Number(ec.unitPrice),
        totalPrice: Number(ec.totalPrice),
      })),
    };
  } else if (booking) {
    const totalAmt = roundMoney(Number(booking.totalPrice));
    const paidAmt = roundMoney(Number(booking.depositPaid));
    context = {
      kind: "BOOKING",
      code: booking.code,
      roomNumber: booking.room.number,
      roomTypeName: booking.room.roomType.name,
      startDate: booking.checkInDate.toISOString(),
      endDate: booking.checkOutDate.toISOString(),
      totalContextAmount: totalAmt,
      paidContextAmount: paidAmt,
      pendingBalance: roundMoney(Math.max(0, totalAmt - paidAmt)),
      roomCost: totalAmt,
      discount: 0,
      extraCharges: [],
    };
  }

  const data: PrintableReceiptData = {
    id: payment.id,
    amount: Number(payment.amount),
    method: payment.method,
    receiptType: payment.receiptType,
    receiptNumber: payment.receiptNumber,
    reference: payment.reference,
    notes: payment.notes,
    createdAt: payment.createdAt.toISOString(),
    cashierName: payment.cashShift?.user?.name ?? session.user.name ?? null,
    hotel: {
      name: hotelConfig?.name || "Hotel Party",
      ruc: hotelConfig?.ruc ?? null,
      address: hotelConfig?.address ?? null,
      phone: hotelConfig?.phone ?? null,
      email: hotelConfig?.email ?? null,
    },
    client: guest
      ? {
          fullName: `${guest.firstName} ${guest.lastName}`,
          documentType: guest.documentType,
          documentNumber: guest.documentNumber,
          businessName: guest.businessName,
          fiscalAddress: guest.fiscalAddress,
        }
      : null,
    context,
  };

  return <PrintableReceipt data={data} />;
}

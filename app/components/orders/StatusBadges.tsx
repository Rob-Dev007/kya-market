import type { DeliveryStatus, OrderStatus } from "@prisma/client";
import type { IconType } from "react-icons";
import { GiStorkDelivery } from "react-icons/gi";
import { MdAccessTimeFilled, MdDone, MdMoneyOff, MdWarning } from "react-icons/md";
import Status from "../Status";

type BadgeStyle = { text: string; icon: IconType; bg: string; color: string };

const PENDING: BadgeStyle = { text: "Pendiente", icon: MdAccessTimeFilled, bg: "bg-slate-200", color: "text-slate-700" };

/** Única definición de cómo se ve cada estado: antes estaba copiada en tres componentes. */
// Record exhaustivo: añadir un valor al enum obliga a definir su badge.
const PAYMENT_BADGES: Record<OrderStatus, BadgeStyle> = {
  PENDING,
  PAID: { text: "Completado", icon: MdDone, bg: "bg-teal-200", color: "text-teal-700" },
  AMOUNT_MISMATCH: { text: "En revisión", icon: MdWarning, bg: "bg-amber-200", color: "text-amber-700" },
  REFUNDED: { text: "Reembolsado", icon: MdMoneyOff, bg: "bg-rose-200", color: "text-rose-700" },
};

const DELIVERY_BADGES: Record<DeliveryStatus, BadgeStyle> = {
  PENDING,
  DISPATCHED: { text: "Despachado", icon: GiStorkDelivery, bg: "bg-purple-200", color: "text-purple-700" },
  DELIVERED: { text: "Entregado", icon: MdDone, bg: "bg-green-200", color: "text-green-700" },
};

function Badge({ style }: { style?: BadgeStyle }) {
  if (!style) return null;
  return <Status text={style.text} icon={style.icon} bg={style.bg} color={style.color} />;
}

export function PaymentStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge style={PAYMENT_BADGES[status]} />;
}

export function DeliveryStatusBadge({ status }: { status: DeliveryStatus | null }) {
  return <Badge style={DELIVERY_BADGES[status ?? "PENDING"]} />;
}

import type { IconType } from "react-icons";
import { GiStorkDelivery } from "react-icons/gi";
import { MdAccessTimeFilled, MdDone } from "react-icons/md";
import Status from "../Status";

type BadgeStyle = { text: string; icon: IconType; bg: string; color: string };

const PENDING: BadgeStyle = { text: "Pendiente", icon: MdAccessTimeFilled, bg: "bg-slate-200", color: "text-slate-700" };

/** Única definición de cómo se ve cada estado: antes estaba copiada en tres componentes. */
const PAYMENT_BADGES: Record<string, BadgeStyle> = {
  pending: PENDING,
  complete: { text: "Completado", icon: MdDone, bg: "bg-teal-200", color: "text-teal-700" },
};

const DELIVERY_BADGES: Record<string, BadgeStyle> = {
  pending: PENDING,
  dispatched: { text: "Despachado", icon: GiStorkDelivery, bg: "bg-purple-200", color: "text-purple-700" },
  delivered: { text: "Entregado", icon: MdDone, bg: "bg-green-200", color: "text-green-700" },
};

function Badge({ style }: { style?: BadgeStyle }) {
  if (!style) return null;
  return <Status text={style.text} icon={style.icon} bg={style.bg} color={style.color} />;
}

export function PaymentStatusBadge({ status }: { status: string }) {
  return <Badge style={PAYMENT_BADGES[status]} />;
}

export function DeliveryStatusBadge({ status }: { status: string | null }) {
  return <Badge style={DELIVERY_BADGES[status ?? "pending"]} />;
}

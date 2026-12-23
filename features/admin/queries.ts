import "server-only";
import prisma from "@/server/db";
import moment from "moment";

export interface DailySales {
  day: string;
  date: string;
  totalAmount: number;
}

/** Ventas pagadas (en centavos) de los últimos 7 días, agrupadas por día. */
export async function getSalesLast7Days(): Promise<DailySales[]> {
  const start = moment().subtract(6, "days").startOf("day");
  const end = moment().endOf("day");

  const orders = await prisma.order.findMany({
    where: {
      createDate: { gte: start.toDate(), lte: end.toDate() },
      status: "complete",
    },
    select: { createDate: true, amount: true },
  });

  // Se agrupa por fecha (YYYY-MM-DD): agrupar por nombre del día mezclaría semanas distintas.
  const byDate = new Map<string, DailySales>();
  for (const cursor = start.clone(); cursor.isSameOrBefore(end, "day"); cursor.add(1, "day")) {
    const date = cursor.format("YYYY-MM-DD");
    byDate.set(date, { day: cursor.format("dddd"), date, totalAmount: 0 });
  }

  for (const order of orders) {
    const entry = byDate.get(moment(order.createDate).format("YYYY-MM-DD"));
    if (entry) entry.totalAmount += order.amount;
  }

  return [...byDate.values()];
}

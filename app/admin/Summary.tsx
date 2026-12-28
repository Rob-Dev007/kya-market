import { Order, Product } from "@prisma/client";
import Heading from "../components/Heading";
import { formatNumber } from "@/shared/format";
import { formatCents } from "@/shared/money";

interface SummaryProps {
  orders: Order[];
  products: Product[];
  users: { id: string }[];
}

type SummaryDataType = {
  label: string;
  digit: number;
  isCurrency?: boolean;
};

const Summary = ({ orders, products, users }: SummaryProps) => {
  // En centavos: se formatea solo al mostrar.
  const totalSaleCents = orders.reduce((acc, item) => (item.status === "PAID" ? acc + item.amount : acc), 0);

  const paidOrders = orders.filter((order) => order.status === "PAID").length;
  const unpaidOrders = orders.filter((order) => order.status === "PENDING").length;

  const summaryData: SummaryDataType[] = [
    { label: "Ventas totales", digit: totalSaleCents, isCurrency: true },
    { label: "Productos totales", digit: products.length },
    { label: "Ordenes totales", digit: orders.length },
    { label: "Ordenes pagadas", digit: paidOrders },
    { label: "Ordenes no pagadas", digit: unpaidOrders },
    { label: "Usuarios totales", digit: users.length },
  ];

  return (
    <div className="max-w-[1150px] m-auto">
      <div className="mt-8 mb-4">
        <Heading title="Resumen" center />
      </div>
      <div className="grid grid-cols-2 gap-3 max-h-50vh overflow-y-auto">
        {summaryData.map((item, index) => (
          <div
            key={index}
            className="rounded-xl border-2 p-4 flex flex-col items-center gap-2 transition"
          >
            <div className="text-xl md:text-4xl font-bold">
              {item.isCurrency ? formatCents(item.digit) : formatNumber(item.digit)}
            </div>
            <div>{item.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Summary;

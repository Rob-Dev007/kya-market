import Container from "@/app/components/Container";
import OrderDetail from "./OrderDetails";
import { getOrderById } from "@/features/orders/queries";
import NullData from "@/app/components/NullData";
import { getCurrentUser } from "@/server/auth/session";
import { redirect } from "next/navigation";

interface PageProps {
    orderId: string;
}

const Page = async ({ params }: { params: Promise<PageProps>}) => {

  const { orderId } = await params;

  const currentUser = await getCurrentUser();
  if (!currentUser) redirect("/login");

  const order = await getOrderById(orderId);

  // Mismo mensaje si no existe o si es de otro usuario: no se revela que el ID existe.
  const canView = order && (order.userId === currentUser.id || currentUser.role === "ADMIN");
  if (!canView) {
    return <NullData title="Orden no encontrada" />;
  }

  return (
    <div className="p-8">
      <Container>
        <OrderDetail order={order} />
      </Container>
    </div>
  );
};

export default Page;

import { getOrders } from "@/features/orders/queries";
import Summary from "./Summary";
import { getProducts } from "@/features/catalog/queries";
import { getUsers } from "@/features/users/queries";
import Container from "../components/Container";
import { getSalesLast7Days } from "@/features/admin/queries";
import BarGraph from "./BarGraph";
import { getCurrentUser } from "@/server/auth/session";
import NullData from "../components/NullData";

const Admin = async()=>{

  // Primero se autoriza; solo después se consultan datos sensibles.
  const currentUser = await getCurrentUser();

  if(currentUser?.role !== 'ADMIN'){
    return <NullData title='Acceso denegado'/>
  }

  const [orders, products, users, graphData] = await Promise.all([
    getOrders(),
    getProducts({ category: null, searchTerm: '' }),
    getUsers(),
    getSalesLast7Days(),
  ]);

  const labels = graphData.map((item) => item.day);
  const amounts = graphData.map((item) => item.totalAmount);

  return (
    <div className="py-8">
      <Container>
        <Summary orders={orders} products={products} users={users} />
        <div className="mt-4 mx-auto max-w-[1150px]">
          <BarGraph labels={labels} amounts={amounts} />
        </div>
      </Container>
    </div>
  );
}

export default Admin;
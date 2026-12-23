import ManageOrdersClient from "./ManageOrdersClient";
import { getCurrentUser } from "@/server/auth/session";
import NullData from "@/app/components/NullData";
import Container from "@/app/components/Container";
import { getOrders } from "@/features/orders/queries";


const ManageOrders = async()=>{

    const currentUser =  await getCurrentUser();

    if(!currentUser || currentUser.role !== 'ADMIN'){
        return <NullData title='Acceso denegado'/>
    }

    const orders = await getOrders();

    return(
        <div className="pt-8">
            <Container>
                <ManageOrdersClient orders={ orders }/>
            </Container>
        </div>
    )

};

export default ManageOrders;
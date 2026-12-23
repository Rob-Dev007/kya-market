import { getCurrentUser } from "@/server/auth/session";
import { getProducts } from "@/features/catalog/queries";
import Container from "@/app/components/Container";
import NullData from "@/app/components/NullData";
import ManageProductsClient from "./ManageProducts";

const ManageProducts = async () =>{

    const currentUser = await getCurrentUser();

    if(!currentUser || currentUser.role !== 'ADMIN'){
        return <NullData title="Acceso denegado"/>
    }

    const products = await getProducts({ category: null, searchTerm: '' });

    return(
        <div className="mt-8">
            <Container>
                <ManageProductsClient products = { products }/>
            </Container>
        </div>
    )

};

export default ManageProducts;
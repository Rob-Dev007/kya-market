import Container from "@/app/components/Container";
import ProductDetails from "./ProductDetails";
import ListaRating from "./ListRating";
import { getProductById } from "@/features/catalog/queries";
import NullData from "@/app/components/NullData";
import AddRating from "./AddRating";
import { getCurrentUser } from "@/server/auth/session";


interface IParams{
    productId : string 
}

const Product = async ({ params } : { params : Promise<IParams> })=>{

    const { productId }= await params;

    const product = await getProductById(productId);

    const user = await getCurrentUser();

    if(!product) return <NullData title="El producto con el ID proporcionado no existe, intentalo nuevamente."/>

    return(
        <div className="p-8">
            <Container>
                <ProductDetails product = { product }/>
                <div className="flex flex-col mt-20 gap-4">
                    <AddRating product={ product } user={ user || null }/>
                    <ListaRating product={ product }/>
                </div>
            </Container>
        </div>
    )
};

export default Product;
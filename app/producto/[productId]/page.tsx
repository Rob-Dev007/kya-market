import Container from "@/app/components/Container";
import ProductDetails from "./ProductDetails";
import ListaRating from "./ListRating";
import { getProductById } from "@/features/catalog/queries";
import NullData from "@/app/components/NullData";
import AddRating from "./AddRating";
import { getCurrentUser } from "@/server/auth/session";
import { canReviewProduct } from "@/features/reviews/queries";


interface IParams{
    productId : string 
}

const Product = async ({ params } : { params : Promise<IParams> })=>{

    const { productId }= await params;

    const [product, user] = await Promise.all([getProductById(productId), getCurrentUser()]);

    if(!product) return <NullData title="El producto con el ID proporcionado no existe, intentalo nuevamente."/>

    // La elegibilidad se decide en el servidor: el cliente ya no recibe las órdenes del usuario.
    const canReview = user ? await canReviewProduct(user.id, product.id) : false;

    return(
        <div className="p-8">
            <Container>
                <ProductDetails product = { product }/>
                <div className="flex flex-col mt-20 gap-4">
                    { canReview && <AddRating productId={ product.id }/> }
                    <ListaRating product={ product }/>
                </div>
            </Container>
        </div>
    )
};

export default Product;
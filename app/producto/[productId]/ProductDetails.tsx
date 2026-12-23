"use client";

import Button from "@/app/components/button";
import ProductImage from "@/app/components/products/ProductoImg";
import SetColor from "@/app/components/products/SetColor";
import SetQuantity from "@/app/components/products/setQuantity";
import { UseCart } from "@/hooks/useCart";
import { Rating } from "@mui/material";
import { Product } from "@prisma/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MdCheckCircle } from "react-icons/md";
import type { CartProduct, SelectedImg } from "@/features/cart/types";
import { MAX_QUANTITY, MIN_QUANTITY } from "@/features/cart/reducer";


interface ProductProps {
    product: Product & {
        images: SelectedImg[],
        reviews: {
          rating: number,
          comment: string
        }[],
        inStock: boolean
      }
}
/** Definido fuera del componente: crearlo en cada render reinicia su estado y el de sus hijos. */
const Horizontal = ()=>{
    return <hr className="w-[30%] my-2"/>
}

const ProductDetails = ({ product }: ProductProps)=>{
    const { handleAddCart, cartProducts } = UseCart();
    const [ cartProduct, setCartProduct ] = useState<CartProduct>({
        id: product.id,
        name: product.name,
        description: product.description,
        category: product.category,
        brand: product.brand,
        selectedImg: {...product.images[0]},
        quantity: 1,
        price: product.price
    })

    const router = useRouter();

    // Estado derivado: se calcula al renderizar, sin un efecto que lo sincronice.
    const isProductInCart = cartProducts?.some((item)=> item.id === product.id) ?? false;

    // Sin reviews, 0/0 daba NaN y el componente Rating recibía un valor inválido.
    const productRating = product.reviews.length > 0
        ? product.reviews.reduce((acc, item)=> item.rating + acc, 0) / product.reviews.length
        : 0
    
    // Sin useCallback: los hijos no están memoizados, así que no evitaba ningún render.
    const handleColorSelected = (value: SelectedImg)=>{
        setCartProduct((prev)=> ({ ...prev, selectedImg: value }));
    };

    const handleQtyIncrease = ()=>{
        setCartProduct((prev)=> prev.quantity >= MAX_QUANTITY ? prev : { ...prev, quantity: prev.quantity + 1 });
    };

    const handleQtyDecrease = ()=>{
        setCartProduct((prev)=> prev.quantity <= MIN_QUANTITY ? prev : { ...prev, quantity: prev.quantity - 1 });
    };

    return(
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <ProductImage cartProduct={ cartProduct } product={ product } handleColorSelected={ handleColorSelected }/>
            <div className="flex flex-col gap-2">
                <h2 className="text-3xl font-medium text-purple-600">{ product.name }</h2>
                <div className="flex gap-1 items-center text-sm">
                    <Rating value={ productRating } readOnly/>
                    <div>{product.reviews.length} reviews</div>
                </div>
                < Horizontal />
                <div className="text-justify">{ product.description }</div>
                < Horizontal />
                <div>
                    <span className="font-semibold uppercase"> Categoria: </span>
                    { product.category }
                </div>
                <div>
                    <span className="font-semibold uppercase">Marca: </span>
                    { product.brand }
                </div>
                <div className={product.inStock ? 'text-teal-400' : 'text-red-400'}>
                    { product.inStock ? 'En Stock' : 'Sin Stock'}
                </div>
                <Horizontal />
                { isProductInCart ? 
                (<>
                    <p className="mb-3 flex gap-1 items-center text-slate-500">
                        <MdCheckCircle className="text-teal-400" size={ 20 }/>
                        <span>Producto agregado al carrito</span>
                    </p>
                    <div className="max-w-[300px]">
                        <Button label="Ver carrito" outline onclick={()=>{ router.push('/cart') }}/>
                    </div>
                </>) : 
                
                (<>
                    <SetColor 
                    images={ product.images }
                    cartProduct={ cartProduct }
                    handleColorSelected={ handleColorSelected }
                    />
                    <Horizontal />
                    <SetQuantity 
                    cartProduct={ cartProduct }
                    handleQtyDecrease={ handleQtyDecrease }
                    handleQtyIncrease={ handleQtyIncrease }
                    />
                    <Horizontal />
                        <div className="max-w-[300px]">
                            <Button label="Agregar al carrito"
                            onclick={ ()=>handleAddCart(cartProduct) }
                        />
                        </div>
                </> )
                }
            </div>
        </div>
    )

};

export default ProductDetails;
"use client";

import Button from "@/app/components/button";
import ProductImage from "@/app/components/products/ProductoImg";
import SetColor from "@/app/components/products/SetColor";
import SetQuantity from "@/app/components/products/setQuantity";
import { UseCart } from "@/hooks/useCart";
import { Rating } from "@mui/material";
import type { ProductWithReviews } from "@/features/catalog/types";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MdCheckCircle } from "react-icons/md";
import type { CartProduct, SelectedImg } from "@/features/cart/types";
import { MAX_QUANTITY, MIN_QUANTITY } from "@/features/cart/reducer";
import { isVariantAvailable, variantMaxQuantity, type CatalogVariant } from "@/features/catalog/variants";


interface ProductProps {
    product: ProductWithReviews
}
/** Definido fuera del componente: crearlo en cada render reinicia su estado y el de sus hijos. */
const Horizontal = ()=>{
    return <hr className="w-[30%] my-2"/>
}

const PurchasableProduct = ({ product, initialVariant }: ProductProps & { initialVariant: CatalogVariant })=>{
    const { handleAddCart, cartProducts } = UseCart();
    const [ cartProduct, setCartProduct ] = useState<CartProduct>({
        id: product.id,
        name: product.name,
        description: product.description,
        category: product.category,
        brand: product.brand,
        selectedImg: {
            color: initialVariant.color,
            colorCode: initialVariant.colorCode,
            image: initialVariant.image,
        },
        quantity: 1,
        priceCents: product.priceCents
    })

    const router = useRouter();

    // Estado derivado: se calcula al renderizar, sin un efecto que lo sincronice.
    const selectedVariant = product.variants.find((variant)=> variant.color === cartProduct.selectedImg.color);
    const maxQuantity = selectedVariant ? variantMaxQuantity(selectedVariant, MAX_QUANTITY) : 0;
    const canBuy = maxQuantity >= MIN_QUANTITY;
    const isProductInCart = cartProducts?.some((item)=> item.id === product.id) ?? false;

    // Sin reviews, 0/0 daba NaN y el componente Rating recibía un valor inválido.
    const productRating = product.reviews.length > 0
        ? product.reviews.reduce((acc, item)=> item.rating + acc, 0) / product.reviews.length
        : 0
    
    // Sin useCallback: los hijos no están memoizados, así que no evitaba ningún render.
    const handleColorSelected = (value: SelectedImg)=>{
        const variant = product.variants.find((item)=> item.color === value.color);
        const max = variant ? variantMaxQuantity(variant, MAX_QUANTITY) : MAX_QUANTITY;
        // La cantidad elegida no puede superar el stock del nuevo color.
        setCartProduct((prev)=> ({ ...prev, selectedImg: value, quantity: Math.max(MIN_QUANTITY, Math.min(prev.quantity, max)) }));
    };

    const handleQtyIncrease = ()=>{
        setCartProduct((prev)=> prev.quantity >= maxQuantity ? prev : { ...prev, quantity: prev.quantity + 1 });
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
                <div className={canBuy ? 'text-teal-400' : 'text-red-400'}>
                    { !canBuy
                        ? `Agotado en ${cartProduct.selectedImg.color}`
                        : selectedVariant?.stock != null && selectedVariant.stock <= 5
                            ? `¡Últimas ${selectedVariant.stock} unidades!`
                            : 'En Stock' }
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
                    variants={ product.variants }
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
                            <Button label={ canBuy ? "Agregar al carrito" : "Agotado" }
                            disabled={ !canBuy }
                            onclick={ ()=>handleAddCart(cartProduct) }
                        />
                        </div>
                </> )
                }
            </div>
        </div>
    )

};

/**
 * Decide qué mostrar antes de usar ningún hook. Un producto sin variantes
 * (p. ej. uno antiguo sin imágenes, que la migración no puede completar)
 * no tiene color que preseleccionar ni imagen que mostrar.
 */
const ProductDetails = ({ product }: ProductProps)=>{
    // Se preselecciona el primer color con stock.
    const initialVariant = product.variants.find(isVariantAvailable) ?? product.variants[0];

    if(!initialVariant){
        return(
            <div className="flex flex-col gap-2 max-w-[700px]">
                <h2 className="text-3xl font-medium text-purple-600">{ product.name }</h2>
                <div className="text-justify">{ product.description }</div>
                <Horizontal />
                <div className="text-red-400">Producto no disponible por el momento</div>
            </div>
        )
    }

    return <PurchasableProduct product={ product } initialVariant={ initialVariant }/>
};

export default ProductDetails;
'use client';
import type { CartProduct, SelectedImg } from "@/features/cart/types";
import { ProductType } from "@/types/product";
import Image from "next/image";

interface ProductImageProps{
    cartProduct: CartProduct,
    product: ProductType,
    handleColorSelected : (value: SelectedImg) => void
}

const ProductImage = ({ cartProduct, product, handleColorSelected }: ProductImageProps)=>{
    return(
    <div className="grid grid-cols-6 gap-2 h-full max-h-[500px] min-h-[300px] sm:min-h-[400px]">
        <div className="flex flex-col items-center justify-center gap-4 cursor-pointer border h-full max-h-[500px] min-h-[300px] sm:min-h-[400px]">
            { product.images.map((image: SelectedImg)=>{
                return <div key={image.color} onClick={()=> handleColorSelected(image)} className={`${cartProduct.selectedImg.color === image.color ? 'border-[1.5px]' : 'border-none'} relative rounded w-[80%] aspect-square border-teal-300`}><Image src={image.image} alt={image.color} fill className="object-contain" unoptimized/></div>
            }) }
        </div>
        <div className="col-span-5 relative aspect-square" >
            <Image fill className="w-full h-full object-contain max-h-[500px] min-h-[300px] sm:min-h-[400px]" src={cartProduct.selectedImg.image} alt={cartProduct.name} unoptimized/>
        </div>
    </div>)
};

export default ProductImage;
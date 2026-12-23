"use client";

import type { CartProduct, SelectedImg } from "@/features/cart/types";
import { isVariantAvailable, type CatalogVariant } from "@/features/catalog/variants";

interface SetColorProps{
    variants: CatalogVariant[],
    cartProduct: CartProduct,
    handleColorSelected : (value: SelectedImg) => void
}

const SetColor = ( { variants, cartProduct, handleColorSelected }: SetColorProps) =>{
    return(
        <div>
            <div className="flex gap-4 items-center">
                <span className="font-semibold uppercase">Color: </span>
                <div className="flex gap-1">
                {
                variants.map((variant)=>{
                    const available = isVariantAvailable(variant);
                    // Un color agotado se puede elegir (para ver que no hay stock), pero se muestra atenuado.
                    return (<button
                    type="button"
                    key={ variant.color }
                    title={ available ? variant.color : `${variant.color} (agotado)` }
                    aria-label={ available ? variant.color : `${variant.color}, agotado` }
                    aria-pressed={ cartProduct.selectedImg.color === variant.color }
                    onClick={ ()=>handleColorSelected({ color: variant.color, colorCode: variant.colorCode, image: variant.image }) }
                    className={`${cartProduct.selectedImg.color === variant.color ? 'border-[1.5px]' : 'border-none'} ${available ? '' : 'opacity-40'} w-7 h-7 rounded-full border-teal-300 flex items-center justify-center`}>
                        <div style={{background: variant.colorCode}} className="h-5 w-5 rounded-full border-[1.2px] border-teal-300 cursor-pointer"></div>
                    </button>)
                })}
                </div>
            </div>
        </div>
    )

};

export default SetColor;

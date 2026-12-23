'use client';

import type { ImageType, VariantDraft } from "@/app/admin/add-products/addProductsForm";
import { useState, useCallback } from "react"
import SelectImage from "./SelectImage";
import Button from "../button";

interface SelectColorProps{
    item: ImageType,
    addImageToState: (value: VariantDraft)=> void,
    removeImageFromState: (value: ImageType)=> void,
    isProductCreated: boolean
}

const SelectColor = ({ item, addImageToState, removeImageFromState, isProductCreated }: SelectColorProps)=>{

    const [ isSelected, setIsSelected ] = useState(false);
    const [ file, setFile ] = useState<File | null>(null);
    const [ stock, setStock ] = useState(0);

    // Reinicio al crear el producto: se ajusta el estado durante el render cuando cambia
    // la prop (patrón recomendado por React), en lugar de un efecto con setState.
    const [ prevIsProductCreated, setPrevIsProductCreated ] = useState(isProductCreated);
    if(isProductCreated !== prevIsProductCreated){
        setPrevIsProductCreated(isProductCreated);
        if(isProductCreated){
            setIsSelected(false);
            setFile(null);
            setStock(0);
        }
    }

    const handleFileChange = useCallback((value: File)=>{
        setFile(value);
        addImageToState({...item, image: value, stock});
    },[addImageToState, item, stock])

    const handleStockChange = (e: React.ChangeEvent<HTMLInputElement>)=>{
        const value = Math.max(0, Math.min(100_000, Math.trunc(Number(e.target.value)) || 0));
        setStock(value);
        if(file) addImageToState({...item, image: file, stock: value});
    }

    const handleCheck = useCallback((e: React.ChangeEvent<HTMLInputElement>)=>{
        setIsSelected(e.target.checked);

        if(!e.target.checked){
            setFile(null);
            removeImageFromState(item);
        }
    }, [removeImageFromState, item])

    return(
        <div className="grid md:grid-cols-2 overflow-y-auto border-b-[1.2px] border-fuchsia-500 items-center">
            <div className="flex flex-row gap-2 items-center h-[60px]">
                <input id={ item.color } type="checkbox" checked={ isSelected } onChange={ handleCheck } className="cursor-pointer" />
                <label htmlFor={ item.color } className="font-medium cursor-pointer">
                    { item.color }
                </label>
            </div>
            <>
                { isSelected && !file && (
                    <div className="col-span-2 text-center">
                        <SelectImage item={ item } handleFileChange={ handleFileChange }/>
                    </div>
                )}
                { file && (
                <div className="flex flex-row items-center justify-between gap-2 text-sm col-span-2">
                    <p className="truncate">{ file?.name }</p>
                    <label className="flex items-center gap-1">
                        Stock
                        <input type="number" min={ 0 } max={ 100000 } step={ 1 } value={ stock } onChange={ handleStockChange } className="w-20 border rounded px-1 py-0.5"/>
                    </label>
                    <div className="w-[80px]">
                        <Button label="Cancelar" small outline onclick={()=>{ setFile(null); removeImageFromState(item)}}/>
                    </div>
                </div>
                )}
            </>
        </div>
    )

};

export default SelectColor;
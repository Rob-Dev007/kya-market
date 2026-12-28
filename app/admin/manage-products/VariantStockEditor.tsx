'use client';

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import type { CatalogProduct } from "@/features/catalog/types";
import type { CatalogVariant } from "@/features/catalog/variants";
import { setVariantStock } from "@/features/catalog/actions";
import Button from "@/app/components/button";

const MAX_STOCK = 100_000;

const VariantRow = ({ variant }: { variant: CatalogVariant & { id: string } })=>{
    const [ value, setValue ] = useState(String(variant.stock ?? 0));
    const [ isSaving, setIsSaving ] = useState(false);
    const router = useRouter();

    const parsed = Number(value);
    const isValid = value !== '' && Number.isInteger(parsed) && parsed >= 0 && parsed <= MAX_STOCK;
    const isDirty = isValid && parsed !== variant.stock;

    const handleSave = async ()=>{
        setIsSaving(true);
        const result = await setVariantStock({ variantId: variant.id, stock: parsed, expectedStock: variant.stock ?? 0 });
        setIsSaving(false);
        if (result.ok) {
            toast.success(`Stock de ${variant.color} actualizado`);
        } else {
            toast.error(result.error);
            // Trae el stock actual: la key de la fila incluye el stock, así que se reinicia con el valor real.
            router.refresh();
        }
    }

    return(
        <div className="flex items-center gap-3 py-2 border-b last:border-b-0">
            <span style={{ background: variant.colorCode }} className="h-5 w-5 rounded-full border border-slate-300"/>
            <span className="w-32 truncate">{ variant.color }</span>
            <span className="w-56 truncate text-xs text-slate-400">{ variant.sku }</span>
            <input
                type="number" min={ 0 } max={ MAX_STOCK } step={ 1 }
                aria-label={ `Stock de ${variant.color}` }
                value={ value }
                onChange={ (e)=> setValue(e.target.value) }
                className={`w-24 border rounded px-2 py-1 ${isValid ? '' : 'border-rose-500'}`}
            />
            <div className="w-28">
                <Button small label={ isSaving ? 'Guardando...' : 'Guardar' } disabled={ !isDirty || isSaving } onclick={ handleSave }/>
            </div>
        </div>
    )
}

interface VariantStockEditorProps{
    product: CatalogProduct,
    onClose: ()=> void
}

/** Edición del stock por color de un producto. */
const VariantStockEditor = ({ product, onClose }: VariantStockEditorProps)=>{
    const editable = product.variants.filter((variant): variant is CatalogVariant & { id: string } => variant.id !== null);

    return(
        <div className="mt-6 border rounded-md p-4 text-base">
            <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold">Stock por color · { product.name }</h3>
                <div className="w-24"><Button small outline label="Cerrar" onclick={ onClose }/></div>
            </div>
            { editable.length === 0
                ? <p className="text-slate-500">Este producto todavía no tiene variantes: ejecuta <code>scripts/migrate-fase-2.mjs</code> para crearlas.</p>
                // key con el stock: al guardar, el valor del servidor reinicia la fila.
                : editable.map((variant)=> <VariantRow key={ `${variant.id}:${variant.stock}` } variant={ variant }/>) }
        </div>
    )
}

export default VariantStockEditor;

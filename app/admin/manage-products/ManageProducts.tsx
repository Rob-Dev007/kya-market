'use client';

import type { CatalogProduct } from "@/features/catalog/types";
import { DataGrid, GridColDef } from "@mui/x-data-grid";
import { formatCents } from "@/shared/money";
import Heading from "@/app/components/Heading";
import Status from "@/app/components/Status";
import { MdClose, MdDone, MdInventory, MdRemoveRedEye, MdDelete } from "react-icons/md";
import ActionsBtn from "@/app/components/ActionsBtn";
import { useCallback, useState } from "react";
import { toast } from "react-hot-toast";
import { useRouter } from "next/navigation";
import { deleteProduct } from "@/features/catalog/actions";
import VariantStockEditor from "./VariantStockEditor";

interface ManageProductsProps{
    products: CatalogProduct[]
}

type RowData = {
    id: string;
    name: string;
    price: string;
    category: string;
    brand: string;
    inStock: boolean;
    /** Unidades totales; null si algún color no tiene stock conocido (producto sin migrar). */
    units: number | null;
  };

const ManageProductsClient = ({ products }: ManageProductsProps)=>{

    const router = useRouter();
    const [ editingId, setEditingId ] = useState<string | null>(null);
    const editingProduct = products.find((product)=> product.id === editingId);

    let rows: RowData[] = [];

    if(products){
        rows = products.map(product=>{
            return{
                id: product.id,
                name: product.name,
                price: formatCents(product.priceCents),
                category: product.category,
                brand: product.brand,
                inStock: product.inStock,
                units: product.variants.every((variant)=> variant.stock !== null)
                    ? product.variants.reduce((acc, variant)=> acc + (variant.stock ?? 0), 0)
                    : null,
            }
        })
    }

    // El servidor borra el producto, sus reviews y sus imágenes en Cloudinary.
    const handleDelete = useCallback(async (id: string)=>{
        toast('¡Eliminando producto, por favor espere...!');
        const result = await deleteProduct({ id });
        if (result.ok) toast.success('Producto eliminado exitosamente');
        else toast.error(result.error);
    }, [])

    const columns: GridColDef[] = [
        {field:'id', headerName:'ID', width:220},
        {field:'name', headerName:'Nombre', width:220},
        {field:'price', 
        headerName:'Precio(USD)', 
        width:100, 
        renderCell:(params)=>{
            return(<div className="font-bold text-slate-500">{ params.row.price }</div>)
        }},
        {field:'category', headerName:'Categoria', width:100},
        {field:'brand', headerName:'Marca', width:120},
        {field:'inStock', 
        headerName:'Stock', 
        width:140, 
        renderCell:(params)=>{
            const units = params.row.units;
            return(
            <div>{ params.row.inStock === true ? 
            <Status text={ units === null ? 'En stock' : `${units} uds.` } icon={ MdDone } bg="bg-teal-200" color="text-teal-700"/> : 
            <Status text="Agotado" icon={ MdClose } bg="bg-rose-200" color='text-rose-700'/> 
            }</div>)
        }},
        {field:'action', 
        headerName:'Acciones', 
        width:210, 
        renderCell:(params)=>{
            return(
            <div className="flex justify-between items-center my-2 gap-4 w-full">
                <ActionsBtn icon={ MdInventory } onClick={ ()=>setEditingId(params.row.id) }/>
                <ActionsBtn icon={ MdDelete } onClick={ ()=>handleDelete(params.row.id) }/>
                <ActionsBtn icon={ MdRemoveRedEye } onClick={ ()=> router.push(`/producto/${params.row.id}`) }/>
            </div>)
        }}, 
    ];

    return(
        <div className="max-w-[1150px] mx-auto text-xl">
            <div className="mb-4 mt-8">
                <Heading title="Administra tus productos" center/>
            </div>
            <div style={{ height: 600, width: "100%" }}>
                <DataGrid
                    rows={rows}
                    columns={columns}
                    initialState={
                        { pagination: { 
                            paginationModel : { page: 0 , pageSize: 9 }
                        } 
                        }}
                    pageSizeOptions={[9, 20]}
                    checkboxSelection
                    sx={{ border: 0 }}
                    disableRowSelectionOnClick
                />
            </div>
            { editingProduct && (
                <VariantStockEditor key={ editingProduct.id } product={ editingProduct } onClose={ ()=> setEditingId(null) }/>
            )}
        </div>
    )
}

export default ManageProductsClient;
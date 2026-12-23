'use client';

import type { CatalogProduct } from "@/features/catalog/types";
import { DataGrid, GridColDef } from "@mui/x-data-grid";
import { formatCents } from "@/shared/money";
import Heading from "@/app/components/Heading";
import Status from "@/app/components/Status";
import { MdClose, MdDone, MdCached, MdRemoveRedEye, MdDelete } from "react-icons/md";
import ActionsBtn from "@/app/components/ActionsBtn";
import { useCallback } from "react";
import { toast } from "react-hot-toast";
import { useRouter } from "next/navigation";
import { deleteProduct, setProductStock } from "@/features/catalog/actions";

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
  };

const ManageProductsClient = ({ products }: ManageProductsProps)=>{

    const router = useRouter();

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
            }
        })
    }

    const handleToggleStock = useCallback(async (id: string, inStock: boolean)=>{
        const result = await setProductStock({ id, inStock: !inStock });
        if (result.ok) toast.success('Estado del producto cambiado');
        else toast.error(result.error);
    }, [])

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
        headerName:'En Stock', 
        width:120, 
        renderCell:(params)=>{
            return(
            <div>{ params.row.inStock === true ? 
            <Status text='En stock' icon={ MdDone } bg="bg-teal-200" color="text-teal-700"/> : 
            <Status text="Agotado" icon={ MdClose } bg="bg-rose-200" color='text-rose-700'/> 
            }</div>)
        }},
        {field:'action', 
        headerName:'Acciones', 
        width:210, 
        renderCell:(params)=>{
            return(
            <div className="flex justify-between items-center my-2 gap-4 w-full">
                <ActionsBtn icon={ MdCached } onClick={ ()=>handleToggleStock(params.row.id, params.row.inStock) }/>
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
             
        </div>
    )
}

export default ManageProductsClient;
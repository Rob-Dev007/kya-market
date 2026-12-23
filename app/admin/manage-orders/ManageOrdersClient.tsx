'use client';

import ActionsBtn from "@/app/components/ActionsBtn";
import Heading from "@/app/components/Heading";
import { DeliveryStatusBadge, PaymentStatusBadge } from "@/app/components/orders/StatusBadges";
import FormatPrices from "@/utils/FormatPrices";
import { GridColDef, DataGrid } from "@mui/x-data-grid";
import type { DeliveryStatus, Order, OrderStatus } from "@prisma/client";
import { AdminUser } from "@/types";
import { updateDeliveryStatus } from "@/features/orders/actions";
import moment from "moment";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { toast } from "react-hot-toast";

import { MdDeliveryDining, MdDone, MdRemoveRedEye } from "react-icons/md";

interface ManageOrdersClientProps{
    orders : ExtendedOrder[];
}

type ExtendedOrder = Order & {
    user : AdminUser
}

type OrderRow = {
    id: string;
    customer: string | null;
    amount: string;
    paymentStatus: OrderStatus;
    date: string;
    deliveryStatus: DeliveryStatus | null;
  };

const ManageOrdersClient = ({ orders }: ManageOrdersClientProps) =>{

    const router = useRouter();

    let rows: OrderRow[] = [];

    if(orders){
        rows = orders.map(order=>{
            return({
                id: order.id,
                customer : order.user.name,
                amount : FormatPrices(order.amount /100),
                paymentStatus : order.status,
                date: moment(order.createDate).fromNow(),
                deliveryStatus: order.deliveryStatus ?? 'PENDING'
            })
        })
    } 

    const handleDispatch = useCallback(async (id: string)=>{
        const result = await updateDeliveryStatus({ id, deliveryStatus: 'DISPATCHED' });
        if (result.ok) toast.success('Orden despachada');
        else toast.error(result.error);
    }, [])

    const handleDeliver = useCallback(async (id: string)=>{
        const result = await updateDeliveryStatus({ id, deliveryStatus: 'DELIVERED' });
        if (result.ok) toast.success('Orden entregada');
        else toast.error(result.error);
    },[])

    const columns : GridColDef[] =[
        { field:'id', headerName:'ID', width:120 },
        { field:'customer', headerName:'Cliente', width:260 },
        { field:'amount', 
        headerName:'Importe(USD)', 
        width:120, 
        renderCell: (params)=>{
            return(<div className="font-bold text-slate-500">{params.row.amount}</div>)
        } },
        { field:'paymentStatus', 
        headerName:'Estado de pago', 
        width:120,
        renderCell:(params)=>{
            return <PaymentStatusBadge status={ params.row.paymentStatus }/>
        }},
        { field:'date', headerName:'Fecha', width:100 },
        { field:'deliveryStatus', 
        headerName:'Estado de entrega', 
        width:120,
        renderCell: (params)=>{
            return <DeliveryStatusBadge status={ params.row.deliveryStatus }/>
        }
        },
        { field:'actions', 
        headerName:'Acciones', 
        width:120, 
        renderCell: (params)=>{
            return(<div className="flex justify-between items-center gap-4 my-2 w-full">
                <ActionsBtn icon={ MdDeliveryDining } onClick={ ()=>handleDispatch(params.row.id) }/>
                <ActionsBtn icon={ MdDone } onClick={ ()=>handleDeliver(params.row.id) }/>
                <ActionsBtn icon={ MdRemoveRedEye } onClick={ ()=>router.push(`/order/${params.row.id}`) }/>
            </div>)
        }}
    ]

    
    return(
        <div className="max-w-[1150px] mx-auto text-xl">
            <div className="mb-4 mt-8">
                <Heading title="Administra las ordenes" center/>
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

export default ManageOrdersClient
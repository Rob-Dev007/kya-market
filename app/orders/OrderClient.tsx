'use client';

import ActionsBtn from "@/app/components/ActionsBtn";
import { DeliveryStatusBadge, PaymentStatusBadge } from "@/app/components/orders/StatusBadges";
import FormatPrices from "@/utils/FormatPrices";
import { GridColDef, DataGrid } from "@mui/x-data-grid";
import type { DeliveryStatus, Order, OrderStatus } from "@prisma/client";
import { PublicUser } from "@/types";
import moment from "moment";
import { useRouter } from "next/navigation";

import { MdRemoveRedEye } from "react-icons/md";

interface OrderClientProps{
    orders : ExtendedOrder[];
}

type ExtendedOrder = Order & {
    user : PublicUser
}

type RowType = {
    id: string;
    customer: string | null;
    amount: string;
    paymentStatus: OrderStatus;
    date: string;
    deliveryStatus: DeliveryStatus | null;
  };

const  OrderClient = ({ orders }: OrderClientProps) =>{

    const router = useRouter();

    let rows: RowType[] = [];

    if(orders){
        rows = orders.map(order=>{
            return({
                id: order.id,
                customer : order.user.name,
                amount : FormatPrices(order.amount /100),
                paymentStatus : order.status,
                date: moment(order.createDate).fromNow(),
                deliveryStatus: order.deliveryStatus
            })
        })
    } 

    const columns : GridColDef[] =[
        { field:'id', headerName:'ID', width:120 },
        { field:'customer', headerName:'Cliente', width:300 },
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
            return(<div className="flex justify-center items-center gap-4 my-2 w-full">
                <ActionsBtn icon={ MdRemoveRedEye } onClick={ ()=>router.push(`/order/${params.row.id}`) }/>
            </div>)
        }}
    ]

    
    return(
        <div className="max-w-[1150px] mx-auto text-xl">
            <div className="mb-4 mt-8">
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

export default OrderClient;
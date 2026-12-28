'use client';

import Heading from "@/app/components/Heading";
import { DeliveryStatusBadge, PaymentStatusBadge } from "@/app/components/orders/StatusBadges";
import { formatCents } from "@/shared/money";
import { Order } from "@prisma/client";
import { orderLines } from "@/features/orders/lines";
import moment from "moment";

import OrderItem from "./OrderItem";

interface OrderDetailProps{
    order : Order 
}

const OrderDetail = ({ order }: OrderDetailProps)=>{

    return(
        <div className="w-max-[1150px] mx-auto flex flex-col gap-2">
            <div className="mt-8">
                <Heading title="Detalles del producto"/>
            </div>
            <div>Order Id: { order.id }</div>
            <div>Total Importe: <span className="font-bold">{ formatCents(order.amount) }</span></div>
            <div className="">
                <div>Estado de pago: </div>
                <div className="flex gap-2 items-center">
                    <PaymentStatusBadge status={ order.status }/>
                </div>
                <div className="flex items-center gap-2">
                    <DeliveryStatusBadge status={ order.deliveryStatus }/>

                </div>
            </div>
            <div>Fecha: { moment(order.createDate).fromNow() }</div>
            <div>
                <h2 className="font-semibold mt-4 mb-2">Productos ordenados</h2>
                <div className="grid grid-cols-5 text-xs gap-4 pb-2 items-center">
                    <div className="col-span-2 justify-self-start">Producto</div>
                    <div className="justify-self-center">Precio</div>
                    <div className="justify-self-center">Cantidad</div>
                    <div className="justify-self-end">Total</div>
                </div>
                { orderLines(order).map(item=> {
                    return <OrderItem key={ `${item.productId}:${item.color}` } item={ item }></OrderItem>
                }) }
            </div>
        </div>
    )
}

export default OrderDetail;
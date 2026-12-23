'use client';

import { UseCart } from "@/hooks/useCart";
import { useRouter } from "next/navigation";
import { StripeElementsOptions, loadStripe } from "@stripe/stripe-js"
import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { Elements } from "@stripe/react-stripe-js";
import CheckoutForm from "./CheckoutForm";
import { getSnapshot as getCartSnapshot } from "@/features/cart/store";
import Button from "../components/button";

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY as string);

type CheckoutStatus = 'loading' | 'ready' | 'error';
type CartKeyEntry = [id: string, quantity: number, color: string];

const CheckoutClient = ()=>{

    const { cartProducts, handleSetPaymentIntent } = UseCart();
    const [ status, setStatus ] = useState<CheckoutStatus>('loading');
    const [ clientSecret, setClientSecret ] = useState('');
    const [ paymentSuccess, setPaymentSuccess ] = useState(false);

    const router = useRouter();

    // Clave estable del contenido del carrito: el efecto solo se repite si cambia lo que se compra.
    const cartKey = cartProducts
        ? JSON.stringify(cartProducts.map((item): CartKeyEntry => [item.id, item.quantity, item.selectedImg.color]))
        : null;

    useEffect(()=>{
        if(!cartKey) return;

        const controller = new AbortController();
        const items = (JSON.parse(cartKey) as CartKeyEntry[]).map(([id, quantity, color]) => ({
            id, quantity, selectedImg: { color },
        }));
        // Se lee sin suscribirse: esta misma petición actualiza el intent y no debe
        // volver a disparar el efecto (antes cada visita hacía dos llamadas a Stripe).
        const { paymentIntent } = getCartSnapshot();

        fetch('/api/create-payment-intent', {
            method: 'POST',
            headers: { "Content-Type": "application/json" },
            // Solo identificadores y cantidades: el servidor resuelve precios e imágenes.
            body: JSON.stringify({ items, payment_intent_id: paymentIntent }),
            signal: controller.signal,
        }).then(async (res)=>{
            if(res.status === 401){
                router.push('/login?callbackUrl=/checkout');
                return;
            }

            const data = await res.json();
            if(!res.ok) throw new Error(data.error || "Error desconocido");
            if(!data.paymentIntent) throw new Error("paymentIntent no definido en la respuesta");

            setClientSecret(data.paymentIntent.client_secret);
            handleSetPaymentIntent(data.paymentIntent.id);
            setStatus('ready');
        }).catch((error: Error)=>{
            if(error.name === 'AbortError') return; // desmontado o carrito cambiado
            setStatus('error');
            toast.error(`Ocurrió un error : ${error.message}`);
        });

        return () => controller.abort();
    }, [ cartKey, handleSetPaymentIntent, router ])

    const options:StripeElementsOptions ={
        clientSecret,
        appearance: { 
            theme: 'stripe',
            labels: 'floating'
         }
    }

    return(
    <div className="w-full">
        { clientSecret && cartProducts && (
            <Elements options={ options } stripe={ stripePromise }>
                <CheckoutForm handlePaymentSuccess={ setPaymentSuccess } clientSecret={ clientSecret }/>
            </Elements>
        )}
        {cartProducts && status === 'loading' && <div className="text-center text-slate-600 font-bold">Cargando pago en linea</div>}
        {status === 'error' && <div className="text-center text-rose-500 font-bold">¡Opsss! Algo salio mal...</div>}
        {paymentSuccess && (
            <div className="flex flex-col items-center gap-4">
                <div className="text-center text-teal-500 font-bold">Pago en linea realizado con exito</div>
                <div className="max-w-[220px] w-full">
                    <Button label="Mira tus ordenes" onclick={ ()=>router.push('/orders') } />
                </div>
            </div>)}
    </div>) 
}

export default CheckoutClient;
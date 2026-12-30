'use client';

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";
import Button from "./components/button";
import Container from "./components/Container";

/**
 * Error boundary de las rutas. Muestra un mensaje genérico (nunca el error
 * real, que puede contener detalles internos) y el `digest`, que permite
 * encontrar el error completo en Sentry o en los logs del servidor.
 */
export default function RouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
    useEffect(() => {
        // Siempre a la consola: con Sentry desactivado (sin DSN) captureException no hace nada.
        console.error(error);
        Sentry.captureException(error);
    }, [error]);

    return (
        <Container>
            <div className="flex flex-col items-center justify-center gap-4 h-[50vh] text-center">
                <h2 className="text-2xl font-semibold">Algo salió mal de nuestro lado</h2>
                <p className="text-slate-500">Estamos teniendo problemas temporales. Inténtalo de nuevo en unos momentos.</p>
                {error.digest && <p className="text-xs text-slate-400">Código de referencia: {error.digest}</p>}
                <div className="max-w-[220px] w-full">
                    <Button label="Reintentar" onclick={() => reset()} />
                </div>
            </div>
        </Container>
    );
}

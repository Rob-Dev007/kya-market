'use client';

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

/**
 * Último recurso: errores del layout raíz, que app/error.tsx no puede
 * capturar porque vive dentro de él. Reemplaza todo el documento, así que
 * no usa componentes del layout ni Tailwind.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
    useEffect(() => {
        // Siempre a la consola: con Sentry desactivado (sin DSN) captureException no hace nada.
        console.error(error);
        Sentry.captureException(error);
    }, [error]);

    return (
        <html lang="es">
            <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, textAlign: "center" }}>
                <div>
                    <h1>Algo salió mal</h1>
                    <p>Estamos teniendo problemas temporales. Inténtalo de nuevo en unos momentos.</p>
                    {error.digest && <p style={{ fontSize: 12, color: "#94a3b8" }}>Código de referencia: {error.digest}</p>}
                    <button onClick={() => reset()}>Reintentar</button>
                </div>
            </body>
        </html>
    );
}

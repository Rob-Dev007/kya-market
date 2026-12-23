import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

/**
 * Proxy (antes "middleware") SOLO para experiencia de usuario: redirige a
 * /login antes de renderizar una página privada.
 *
 * ⚠️ NO es una capa de autorización. El middleware de Next ya tuvo bypasses
 * (CVE-2025-29927) y el rol del JWT puede estar desactualizado. Toda página,
 * Server Action y route handler vuelve a verificar sesión y rol en el servidor.
 */
export async function proxy(request: NextRequest) {
  // Única lectura directa de process.env fuera de server/env.ts: server/env es server-only.
  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });

  if (!token) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("callbackUrl", request.nextUrl.pathname + request.nextUrl.search);
    return NextResponse.redirect(loginUrl);
  }

  if (request.nextUrl.pathname.startsWith("/admin") && token.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/orders", "/order/:path*", "/checkout"],
};

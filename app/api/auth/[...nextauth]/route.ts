import NextAuth from "next-auth";
import type { NextRequest } from "next/server";
import { getAuthOptions } from "@/server/auth/options";

type RouteContext = { params: Promise<{ nextauth: string[] }> };

// Las opciones se resuelven por petición (perezosamente) en lugar de al importar el módulo.
function handler(req: NextRequest, context: RouteContext) {
  return NextAuth(req, context, getAuthOptions());
}

export { handler as GET, handler as POST };

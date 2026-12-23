import { PrismaAdapter } from "@next-auth/prisma-adapter";
import NextAuth, { AuthOptions } from "next-auth";
import prisma from "@/server/db";
import GoogleProvider, { GoogleProfile } from "next-auth/providers/google";
import { isAdminEmail } from "@/server/auth/admin";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcrypt"

export const authOptions : AuthOptions = {
    adapter : PrismaAdapter(prisma),
    providers : [
        GoogleProvider({
            clientId : process.env.GOOGLE_CLIENT_ID as string,
            clientSecret : process.env.GOOGLE_CLIENT_SECRET as string
        }),
        CredentialsProvider({
            name : 'credentials',
            credentials :{
                email: {
                    label : 'email',
                    type : 'email'
                },
                password : {
                    label : 'password',
                    type : 'password'
                }
            },
            async authorize(credentials){
                if(!credentials?.email || !credentials.password){
                    throw new Error('Credenciales inválidas');
                }
            // Búsqueda insensible a mayúsculas: el registro guarda emails en minúsculas,
            // pero hay cuentas antiguas guardadas tal como se escribieron.
            const user = await prisma.user.findFirst({
                where : {
                    email : { equals: credentials.email.trim(), mode: 'insensitive' }
                }
            })
            if(!user || !user?.hashedPassword){
                throw new Error('Credenciales inválidas');
            }
            const correctPassword = await bcrypt.compare(
                credentials.password,
                user.hashedPassword
            )
            if(!correctPassword){
                throw new Error('Credenciales inválidas');
            }
            return user;
            }

        })
    ],
    callbacks: {
        async jwt({ token, user, account, profile }) {
          if (user) {
            token.role = user.role;

            // Única vía de promoción a ADMIN: login con Google y email verificado por Google.
            // Las cuentas con contraseña nunca se promueven, porque nadie verificó su email.
            const googleVerified =
              account?.provider === 'google' && (profile as GoogleProfile | undefined)?.email_verified === true;

            if (googleVerified && user.role !== 'ADMIN' && isAdminEmail(user.email)) {
              await prisma.user.update({ where: { id: user.id }, data: { role: 'ADMIN' } });
              token.role = 'ADMIN';
            }
          }
          return token;
        },
        async session({ session, token }) {
          if (token && session.user) {
            session.user.role = token.role;
          }
          return session;
        },
    },
    pages:{
        signIn: '/login'
    },
    debug : process.env.NODE_ENV === 'development',
    session: {
        strategy : 'jwt'
    },
    secret : process.env.NEXTAUTH_SECRET
}

export default NextAuth(authOptions);
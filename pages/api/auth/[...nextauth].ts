import { PrismaAdapter } from "@next-auth/prisma-adapter";
import NextAuth, { AuthOptions } from "next-auth";
import prisma from "@/libs/prismadb";
import GoogleProvider from "next-auth/providers/google";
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
        async signIn({ user }) {
            const adminEmails = process.env.ADMIN_EMAILS?.split(',') || [];
        
            if (user?.email && adminEmails.includes(user.email) && user.role !== 'ADMIN') {
              await prisma.user.update({
                where: { email: user.email },
                data: { role: 'ADMIN' },
              });
            }
        
            return true;
          },
        async jwt({ token, user }) {
          if (user) {
            token.role = user.role;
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
    events: {
        async createUser({ user }) {
          const adminEmails = process.env.ADMIN_EMAILS?.split(',') || [];
      
          if (user?.email && adminEmails.includes(user.email)) {
            await prisma.user.update({
              where: { email: user.email },
              data: { role: 'ADMIN' },
            });
          }
        }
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
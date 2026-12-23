import NextAuth from "next-auth"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { prisma } from "@/lib/prisma"
import authConfig from "./auth.config"
import Credentials from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import { rateLimit } from "@/lib/rate-limit"
import { z } from "zod"

export const {
    handlers,
    auth,
    signIn,
    signOut,
} = NextAuth({
    adapter: PrismaAdapter(prisma) as any,
    session: { strategy: "jwt" },
    providers: [
        ...authConfig.providers,
        Credentials({
            async authorize(credentials) {
                const input = z.object({ email: z.string().trim().email().max(254), password: z.string().min(1).max(72) }).safeParse(credentials)
                if (!input.success || Buffer.byteLength(input.data.password, "utf8") > 72) return null
                const email = input.data.email.toLowerCase()
                if (!(await rateLimit("login:" + email, { windowMs: 60_000, max: 5 })).success) return null

                const user = await prisma.user.findUnique({
                    where: { email },
                })

                if (!user || !user.password) return null

                const isPasswordValid = await bcrypt.compare(
                    input.data.password,
                    user.password
                )

                if (!isPasswordValid) return null

                return user
            },
        }),
    ],
    callbacks: {
        ...authConfig.callbacks,
        async session({ session, token }) {
            if (session.user) {
                if (token.sub) session.user.id = token.sub;
                if (token.role) session.user.role = token.role as "ADMIN" | "STUDENT";
            }
            return session;
        },
        async jwt({ token, user, trigger, session }) {
            if (user) {
                token.role = user.role
            }

            if (token.sub) {
                const existingUser = await prisma.user.findUnique({
                    where: { id: token.sub },
                    select: { role: true, sessionVersion: true }
                })
                if (!existingUser) return null
                if (!user && (token.sessionVersion ?? 0) !== existingUser.sessionVersion) return null
                token.sessionVersion = existingUser.sessionVersion
                token.role = existingUser.role
            }

            return token
        },
    },
    pages: {
        signIn: "/auth/sign-in",
    },
    secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
    trustHost: true,
})

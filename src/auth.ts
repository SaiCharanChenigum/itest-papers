import NextAuth from "next-auth"
import Google from "next-auth/providers/google"
import Credentials from "next-auth/providers/credentials"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { prisma } from "@/lib/db"
import { compare } from "bcryptjs"
import type { NextAuthConfig } from "next-auth"

export const authConfig = {
    adapter: PrismaAdapter(prisma) as any,
    providers: [
        Credentials({
            name: "credentials",
            credentials: {
                email: { label: "Email", type: "email" },
                password: { label: "Password", type: "password" }
            },
            async authorize(credentials) {
                if (!credentials?.email || !credentials?.password) {
                    return null
                }

                const user = await prisma.user.findUnique({
                    where: { email: credentials.email as string }
                })

                if (!user || !user.password) {
                    return null
                }

                const isValidPassword = await compare(
                    credentials.password as string,
                    user.password
                )

                if (!isValidPassword) {
                    return null
                }

                // Check if user is blocked by admin
                try {
                    const blockRows = await prisma.$queryRawUnsafe<Array<{ isBlocked: boolean | null }>>(
                        'SELECT "isBlocked" FROM "User" WHERE id = $1 LIMIT 1',
                        user.id
                    )
                    if (blockRows[0]?.isBlocked) {
                        throw new Error("ACCOUNT_BLOCKED")
                    }
                } catch (err: any) {
                    if (err?.message === "ACCOUNT_BLOCKED") {
                        throw err
                    }
                }

                return {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    role: user.role,
                    isBlocked: false,
                }
            }
        })
    ],
    callbacks: {
        async redirect({ url, baseUrl }) {
            // Allows relative URLs
            if (url.startsWith("/")) return `${baseUrl}${url}`
            // Allows URLs on the same origin
            else if (new URL(url).origin === baseUrl) return url
            return baseUrl
        },
        async jwt({ token, user }) {
            if (user) {
                token.id = user.id
                token.role = user.role
                token.isBlocked = (user as any).isBlocked ?? false
            }
            // Refresh block status only in Node.js runtime (Next.js Edge middleware cannot run Prisma)
            if (token.id && process.env.NEXT_RUNTIME === "nodejs") {
                try {
                    const rows = await prisma.$queryRawUnsafe<Array<{ isBlocked: boolean | null }>>(
                        'SELECT "isBlocked" FROM "User" WHERE id = $1 LIMIT 1',
                        token.id as string
                    )
                    if (rows.length > 0) {
                        token.isBlocked = Boolean(rows[0].isBlocked)
                    }
                } catch {
                    // Ignore transient DB errors
                }
            }
            return token
        },
        async session({ session, token }) {
            if (session.user) {
                session.user.id = token.id as string
                session.user.role = token.role as string
                ;(session.user as any).isBlocked = Boolean(token.isBlocked)
            }
            return session
        }
    },
    pages: {
        signIn: "/login",
        error: "/login",
    },
    session: {
        strategy: "jwt",
        maxAge: 30 * 24 * 60 * 60,   // Session lasts 30 days
        updateAge: 24 * 60 * 60,      // Refresh the 30-day timer once per day on visit
    },
    secret: process.env.NEXTAUTH_SECRET,
} satisfies NextAuthConfig

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig)

import { auth } from "@/auth"
import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

export default auth((req) => {
    const isLoggedIn = !!req.auth
    const isBlocked = Boolean((req.auth?.user as any)?.isBlocked)
    const { pathname } = req.nextUrl

    // Block access for blocked users
    if (isLoggedIn && isBlocked) {
        if (pathname.startsWith("/api") && !pathname.startsWith("/api/auth")) {
            return NextResponse.json(
                { error: "Your account has been blocked by the administrator." },
                { status: 403 }
            )
        }
        if (!pathname.startsWith("/login") && !pathname.startsWith("/api/auth")) {
            return NextResponse.redirect(new URL("/login?blocked=true", req.url))
        }
    }

    // Protect API routes (except public ones)
    if (pathname.startsWith("/api")) {
        // Public API routes
        const publicApiRoutes = [
            "/api/auth",
            "/api/subjects",
            "/api/social-links",
            "/api/payment/status",
        ]

        const isPublicApi = publicApiRoutes.some(route => pathname.startsWith(route))

        if (!isPublicApi && !isLoggedIn) {
            return NextResponse.json(
                { error: "Authentication required" },
                { status: 401 }
            )
        }
    }

    // Protect dashboard and user-specific pages
    if (pathname.startsWith("/dashboard") || pathname.startsWith("/profile")) {
        if (!isLoggedIn) {
            return NextResponse.redirect(new URL("/login", req.url))
        }
    }

    // Protect admin routes
    if (pathname.startsWith("/admin")) {
        if (!isLoggedIn) {
            return NextResponse.redirect(new URL("/login", req.url))
        }
        if (req.auth?.user?.role !== "ADMIN") {
            return NextResponse.redirect(new URL("/dashboard", req.url))
        }
    }

    // Redirect logged-in users away from login/register pages
    if ((pathname === "/login" || pathname === "/register") && isLoggedIn) {
        return NextResponse.redirect(new URL("/dashboard", req.url))
    }

    return NextResponse.next()
})

export const config = {
    matcher: [
        "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
    ],
}

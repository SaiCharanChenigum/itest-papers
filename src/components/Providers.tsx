"use client"

import { useEffect, useState } from "react"
import { SessionProvider } from "next-auth/react"
import { Toaster } from "sonner"
import { CartProvider } from "@/context/CartContext"
import { UnlockProvider } from "@/context/UnlockContext"
import UnlockModal from "@/components/UnlockModal"
import FloatingUnlockBar from "@/components/FloatingUnlockBar"

function ResponsiveToaster() {
    const [isMobile, setIsMobile] = useState(false)

    useEffect(() => {
        const media = window.matchMedia("(max-width: 639px)")
        const update = () => setIsMobile(media.matches)
        update()
        media.addEventListener("change", update)
        return () => media.removeEventListener("change", update)
    }, [])

    return (
        <Toaster
            position={isMobile ? "top-center" : "top-right"}
            richColors
            toastOptions={{
                duration: 4000,
            }}
        />
    )
}

export default function Providers({ children }: { children: React.ReactNode }) {
    return (
        <SessionProvider>
            <CartProvider>
                <UnlockProvider>
                    {children}
                    <UnlockModal />
                    <FloatingUnlockBar />
                    <ResponsiveToaster />
                </UnlockProvider>
            </CartProvider>
        </SessionProvider>
    )
}

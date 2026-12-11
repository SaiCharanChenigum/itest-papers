"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ChevronDown } from "lucide-react";
import { useSession, signOut } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/Button";
import { NavButton } from "@/components/ui/NavButton";
import { useCart } from "@/context/CartContext";

const icseSubjects = [
  { label: "ICSE Class 9 Biology", to: "/icse-class-9-biology" },
  { label: "ICSE Class 9 Chemistry", to: "/icse-class-9-chemistry" },
  { label: "ICSE Class 10 Biology", to: "/icse-class-10-biology" },
  { label: "ICSE Class 10 Chemistry", to: "/icse-class-10-chemistry" },
];

const Header = () => {
  const { data: session } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [icseOpen, setIcseOpen] = useState(false);
  const pathname = usePathname();
  const { cartCount } = useCart();

  // Do not render the public student header on admin pages (admin has its own dedicated portal shell)
  if (pathname?.startsWith("/admin")) {
    return null;
  }

  // Close mobile drawer whenever the page changes (navigation complete)
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-50">
      {/* Top Navbar */}
      <div className="relative z-50 bg-background border-b border-border">
        <div className="container-main flex items-center justify-between h-16 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center -ml-4">
            <img src="/itestpapers official logo (2).svg" alt="itestpapers" className="h-[120px] w-auto" />
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1">
            <Link href="/" className="px-3 py-2 text-sm font-medium text-foreground/80 hover:text-primary transition-colors rounded-lg hover:bg-accent">
              Home
            </Link>

            {/* ICSE Section */}
            <div className="relative group">
              <button className="flex items-center gap-1 px-3 py-2 text-sm font-medium text-foreground/80 hover:text-primary transition-colors rounded-lg hover:bg-accent">
                ICSE <ChevronDown className="h-3.5 w-3.5" />
              </button>
              <div className="absolute top-full left-0 pt-1 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                <div className="bg-card border border-border rounded-xl shadow-lg p-2 min-w-[230px]">
                  {icseSubjects.map((s) => (
                    <NavButton
                      key={s.to}
                      href={s.to}
                      variant="ghost"
                      size="sm"
                      className="flex items-center w-full text-left justify-start px-3 py-2 text-sm text-foreground/80 hover:text-primary hover:bg-accent rounded-lg h-auto font-normal"
                    >
                      {s.label}
                    </NavButton>
                  ))}
                </div>
              </div>
            </div>

            {/* IGCSE Section */}
            <Link
              href="/igcse"
              className="px-3 py-2 text-sm font-medium text-foreground/80 hover:text-primary transition-colors rounded-lg hover:bg-accent"
            >
              IGCSE
            </Link>

            <Link href="/pricing" className="px-3 py-2 text-sm font-medium text-foreground/80 hover:text-primary transition-colors rounded-lg hover:bg-accent">
              Pricing
            </Link>
            <Link href="/blog" className="px-3 py-2 text-sm font-medium text-foreground/80 hover:text-primary transition-colors rounded-lg hover:bg-accent">
              Blog
            </Link>
            <Link
              href="/cart"
              className="px-3 py-2 text-sm font-medium text-foreground/80 hover:text-primary transition-colors rounded-lg hover:bg-accent flex items-center gap-1"
            >
              Cart {cartCount > 0 && <span className="bg-primary text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">{cartCount}</span>}
            </Link>
          </nav>

          <div className="hidden md:flex items-center gap-2">
            {session ? (
              <>
                <NavButton variant="ghost" href="/dashboard">
                  Dashboard
                </NavButton>
                <Button variant="outline" onClick={() => signOut({ callbackUrl: '/logout-success' })}>
                  Logout
                </Button>
              </>
            ) : (
              <>
                <NavButton variant="ghost" href="/login">
                  Login
                </NavButton>
                <NavButton href="/register">
                  Register
                </NavButton>
              </>
            )}
          </div>

          {/* Mobile toggle */}
          <button className="md:hidden p-2 text-foreground" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle Menu">
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav with Slide-down Card Animation and Darkened Backdrop */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            {/* Rich Darkened Background Backdrop (70% dark + subtle blur) covering entire viewport */}
            <motion.div
              key="mobile-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="fixed inset-0 bg-black/70 z-30 md:hidden backdrop-blur-xs"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />

            {/* Mobile Nav Card Drawer with Smooth Physical Slide-down/Slide-up */}
            <motion.div
              key="mobile-drawer"
              initial={{ y: "-100%" }}
              animate={{ y: "0%" }}
              exit={{ y: "-100%" }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="absolute top-16 left-0 right-0 z-40 md:hidden bg-background border-b border-border shadow-2xl max-h-[calc(100vh-5rem)] overflow-y-auto"
            >
              <nav className="px-4 py-2 divide-y divide-border/60">
                <div className="py-0.5">
                  <Link
                    href="/"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center w-full px-3 py-3 text-sm font-medium rounded-lg hover:bg-accent active:bg-accent/80 transition-colors"
                  >
                    Home
                  </Link>
                </div>

                {/* Mobile ICSE Accordion */}
                <div className="py-0.5">
                  <button
                    onClick={() => setIcseOpen(!icseOpen)}
                    className="flex items-center justify-between w-full px-3 py-3 text-sm font-medium rounded-lg hover:bg-accent active:bg-accent/80 transition-colors"
                  >
                    <span>ICSE</span>
                    <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${icseOpen ? "rotate-180" : ""}`} />
                  </button>
                  {icseOpen && (
                    <div className="pl-3 pr-1 py-1.5 space-y-1 bg-muted/30 rounded-lg my-1">
                      {icseSubjects.map((s) => (
                        <NavButton
                          key={s.to}
                          href={s.to}
                          variant="ghost"
                          size="sm"
                          className="flex items-center w-full text-left justify-start px-3 py-2 text-sm text-muted-foreground hover:text-primary rounded-lg h-auto font-normal"
                        >
                          {s.label}
                        </NavButton>
                      ))}
                    </div>
                  )}
                </div>

                {/* Mobile IGCSE Link */}
                <div className="py-0.5">
                  <Link
                    href="/igcse"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center w-full px-3 py-3 text-sm font-medium rounded-lg hover:bg-accent active:bg-accent/80 transition-colors"
                  >
                    IGCSE
                  </Link>
                </div>

                <div className="py-0.5">
                  <Link
                    href="/pricing"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center w-full px-3 py-3 text-sm font-medium rounded-lg hover:bg-accent active:bg-accent/80 transition-colors"
                  >
                    Pricing
                  </Link>
                </div>

                <div className="py-0.5">
                  <Link
                    href="/blog"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center w-full px-3 py-3 text-sm font-medium rounded-lg hover:bg-accent active:bg-accent/80 transition-colors"
                  >
                    Blog
                  </Link>
                </div>

                <div className="py-0.5">
                  <Link
                    href="/cart"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-between w-full px-3 py-3 text-sm font-medium rounded-lg hover:bg-accent active:bg-accent/80 transition-colors"
                  >
                    <span>Cart</span>
                    {cartCount > 0 && <span className="bg-primary text-white text-[10px] font-bold px-2 py-0.5 rounded-full">{cartCount}</span>}
                  </Link>
                </div>
              </nav>

              <div className="px-4 pt-3 pb-4 border-t border-border/60 flex flex-col gap-2.5">
                {session ? (
                  <>
                    <NavButton variant="outline" className="w-full h-11" href="/dashboard" onClick={() => setMobileOpen(false)}>Dashboard</NavButton>
                    <Button variant="outline" className="w-full h-11" onClick={() => { signOut({ callbackUrl: '/logout-success' }); setMobileOpen(false); }}>Logout</Button>
                  </>
                ) : (
                  <>
                    <NavButton variant="outline" className="w-full h-11" href="/login" onClick={() => setMobileOpen(false)}>Login</NavButton>
                    <NavButton className="w-full h-11" href="/register" onClick={() => setMobileOpen(false)}>Register</NavButton>
                  </>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
};

export default Header;

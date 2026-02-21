"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Anchor, Menu, X, Moon, Sun, ChevronRight, Waves } from "lucide-react";
import { cn } from "@/lib/utils";
import { Space_Grotesk } from "next/font/google";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Fleet", href: "/fleet" },
  { label: "Destinations", href: "/destinations" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export default function Navbar() {
  const pathname = usePathname();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const stored = localStorage.getItem("theme");
    if (stored === "light") {
      setIsDark(false);
      document.documentElement.classList.remove("dark");
    } else {
      setIsDark(true);
      document.documentElement.classList.add("dark");
    }
  }, []);

  const handleScroll = useCallback(() => {
    setIsScrolled(window.scrollY > 20);
  }, []);

  useEffect(() => {
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  useEffect(() => {
    setIsMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (isMobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobileOpen]);

  const toggleDarkMode = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add("dark");
        localStorage.setItem("theme", "dark");
      } else {
        document.documentElement.classList.remove("dark");
        localStorage.setItem("theme", "light");
      }
      return next;
    });
  }, []);

  return (
    <>
      <header
        className={cn(
          spaceGrotesk.variable,
          "font-[family-name:var(--font-space-grotesk)]",
          "fixed top-0 left-0 right-0 z-50 transition-all duration-300",
          isScrolled
            ? "bg-card border-b border-border shadow-sm"
            : "bg-transparent"
        )}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 lg:h-18">
            {/* ── Logo ─────────────────────────────────────────── */}
            <Link
              href="/"
              className="flex items-center gap-2.5 group select-none"
              aria-label="AzureSail — Home"
            >
              <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-primary text-primary-foreground shadow-md group-hover:shadow-lg transition-all duration-200 group-hover:scale-105 active:scale-95">
                <Anchor className="w-5 h-5" strokeWidth={2.2} />
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-primary border-2 border-card animate-pulse" />
              </div>
              <div className="flex flex-col leading-none">
                <span className="text-xl font-700 tracking-tight text-foreground group-hover:text-primary transition-colors duration-200">
                  Azure<span className="text-primary">Sail</span>
                </span>
                <span className="text-[9px] font-500 tracking-[0.2em] uppercase text-muted-foreground">
                  Yacht Rentals
                </span>
              </div>
            </Link>

            {/* ── Desktop Nav Links ─────────────────────────────── */}
            <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
              {NAV_LINKS.map((link) => {
                const isActive = pathname === link.href || (link.href !== "/" && pathname.startsWith(link.href));
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={cn(
                      "relative px-4 py-2 rounded-lg text-sm font-500 transition-all duration-200",
                      "hover:bg-muted hover:text-foreground",
                      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
                      isActive
                        ? "text-primary bg-primary/10 font-600"
                        : "text-muted-foreground"
                    )}
                    aria-current={isActive ? "page" : undefined}
                  >
                    {link.label}
                    {isActive && (
                      <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-4 h-0.5 rounded-full bg-primary" />
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* ── Desktop Actions ───────────────────────────────── */}
            <div className="hidden md:flex items-center gap-3">
              {/* Dark mode toggle */}
              {mounted && (
                <button
                  onClick={toggleDarkMode}
                  aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
                  className={cn(
                    "relative w-9 h-9 rounded-lg flex items-center justify-center",
                    "text-muted-foreground hover:text-foreground hover:bg-muted",
                    "transition-all duration-200 active:scale-95",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                  )}
                >
                  <Sun
                    className={cn(
                      "absolute w-4.5 h-4.5 transition-all duration-300",
                      isDark ? "opacity-0 rotate-90 scale-50" : "opacity-100 rotate-0 scale-100"
                    )}
                    strokeWidth={2}
                  />
                  <Moon
                    className={cn(
                      "absolute w-4.5 h-4.5 transition-all duration-300",
                      isDark ? "opacity-100 rotate-0 scale-100" : "opacity-0 -rotate-90 scale-50"
                    )}
                    strokeWidth={2}
                  />
                </button>
              )}

              {/* Book Now CTA */}
              <Link
                href="/booking"
                className={cn(
                  "inline-flex items-center gap-2 px-5 py-2.5 rounded-lg",
                  "bg-primary text-primary-foreground text-sm font-600",
                  "shadow-md hover:shadow-lg hover:opacity-90",
                  "transition-all duration-200 active:scale-95",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                )}
              >
                <Waves className="w-4 h-4" strokeWidth={2} />
                Book Now
              </Link>
            </div>

            {/* ── Mobile Actions ────────────────────────────────── */}
            <div className="flex md:hidden items-center gap-2">
              {mounted && (
                <button
                  onClick={toggleDarkMode}
                  aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
                  className={cn(
                    "w-9 h-9 rounded-lg flex items-center justify-center relative",
                    "text-muted-foreground hover:text-foreground hover:bg-muted",
                    "transition-all duration-200 active:scale-95"
                  )}
                >
                  <Sun
                    className={cn(
                      "absolute w-4.5 h-4.5 transition-all duration-300",
                      isDark ? "opacity-0 rotate-90 scale-50" : "opacity-100 rotate-0 scale-100"
                    )}
                    strokeWidth={2}
                  />
                  <Moon
                    className={cn(
                      "absolute w-4.5 h-4.5 transition-all duration-300",
                      isDark ? "opacity-100 rotate-0 scale-100" : "opacity-0 -rotate-90 scale-50"
                    )}
                    strokeWidth={2}
                  />
                </button>
              )}

              <button
                onClick={() => setIsMobileOpen((v) => !v)}
                aria-label={isMobileOpen ? "Close navigation menu" : "Open navigation menu"}
                aria-expanded={isMobileOpen}
                aria-controls="mobile-menu"
                className={cn(
                  "w-9 h-9 rounded-lg flex items-center justify-center",
                  "text-muted-foreground hover:text-foreground hover:bg-muted",
                  "transition-all duration-200 active:scale-95"
                )}
              >
                <span className="relative w-5 h-5 flex items-center justify-center">
                  <Menu
                    className={cn(
                      "absolute w-5 h-5 transition-all duration-200",
                      isMobileOpen ? "opacity-0 rotate-90 scale-50" : "opacity-100 rotate-0 scale-100"
                    )}
                    strokeWidth={2}
                  />
                  <X
                    className={cn(
                      "absolute w-5 h-5 transition-all duration-200",
                      isMobileOpen ? "opacity-100 rotate-0 scale-100" : "opacity-0 -rotate-90 scale-50"
                    )}
                    strokeWidth={2}
                  />
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* ── Mobile Drawer ──────────────────────────────────────── */}
        <div
          id="mobile-menu"
          role="navigation"
          aria-label="Mobile navigation"
          className={cn(
            "md:hidden overflow-hidden transition-all duration-300 ease-in-out",
            "border-t border-border bg-card",
            isMobileOpen ? "max-h-screen opacity-100" : "max-h-0 opacity-0"
          )}
        >
          <div className="px-4 pt-4 pb-6 space-y-1">
            {NAV_LINKS.map((link, i) => {
              const isActive = pathname === link.href || (link.href !== "/" && pathname.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "flex items-center justify-between px-4 py-3 rounded-xl text-sm font-500",
                    "transition-all duration-200 active:scale-[0.98]",
                    "animate-in fade-in slide-in-from-top-2",
                    isActive
                      ? "bg-primary/10 text-primary font-600"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                  style={{ animationDelay: `${i * 40}ms`, animationFillMode: "both" }}
                  aria-current={isActive ? "page" : undefined}
                >
                  <span>{link.label}</span>
                  <ChevronRight
                    className={cn(
                      "w-4 h-4 transition-transform duration-200",
                      isActive ? "text-primary translate-x-0.5" : "text-muted-foreground/50"
                    )}
                    strokeWidth={2}
                  />
                </Link>
              );
            })}

            {/* Mobile Book Now */}
            <div
              className="pt-3 animate-in fade-in slide-in-from-top-2"
              style={{ animationDelay: `${NAV_LINKS.length * 40}ms`, animationFillMode: "both" }}
            >
              <Link
                href="/booking"
                className={cn(
                  "flex items-center justify-center gap-2 w-full px-5 py-3 rounded-xl",
                  "bg-primary text-primary-foreground text-sm font-600",
                  "shadow-md hover:opacity-90 active:scale-[0.98]",
                  "transition-all duration-200"
                )}
              >
                <Waves className="w-4 h-4" strokeWidth={2} />
                Book Now
              </Link>
            </div>

            {/* Mobile footer info */}
            <div
              className="pt-4 pb-1 px-4 flex items-center gap-2 animate-in fade-in slide-in-from-top-2"
              style={{ animationDelay: `${(NAV_LINKS.length + 1) * 40}ms`, animationFillMode: "both" }}
            >
              <Anchor className="w-3.5 h-3.5 text-primary" strokeWidth={2} />
              <span className="text-xs text-muted-foreground tracking-wide">
                Premium yacht charters worldwide
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Backdrop overlay for mobile */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-background/60 backdrop-blur-sm md:hidden"
          aria-hidden="true"
          onClick={() => setIsMobileOpen(false)}
        />
      )}
    </>
  );
}
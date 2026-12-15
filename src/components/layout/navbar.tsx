"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { ThemeToggle } from "./theme-toggle";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { siteConfig } from "@/lib/utils";

export function Navbar() {
  const pathname = usePathname();
  const { data: session } = authClient.useSession();
  // Only changes which link is shown. The server decides what each role can open.
  const role = (session?.user as { role?: string } | undefined)?.role;
  const home =
    role === "author" || role === "admin"
      ? { href: "/dashboard", label: "Dashboard" }
      : { href: "/account", label: "Account" };
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = [
    { href: "/", label: "Home" },
    { href: "/blog", label: "Blog" },
  ];

  return (
    <nav className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--background)]/80 backdrop-blur-xl">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-fuchsia-500 flex items-center justify-center transition-transform group-hover:scale-110">
            <span className="text-white font-mono font-bold text-sm">
              {"</>"}
            </span>
          </div>
          <span className="text-lg font-medium tracking-tight">
            {siteConfig.name}
          </span>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-1">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${pathname === link.href
                ? "bg-[var(--surface)] text-[var(--foreground)]"
                : "text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--surface)]"
                }`}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Right Side */}
        <div className="hidden md:flex items-center gap-3">
          <ThemeToggle />
          {session ? (
            <Link
              href={home.href}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-gradient-to-r from-blue-600 to-fuchsia-500 text-white hover:opacity-90 transition-opacity"
            >
              {home.label}
            </Link>
          ) : (
            <Link
              href="/auth/signin"
              className="px-4 py-2 rounded-lg text-sm font-semibold text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
            >
              Sign in
            </Link>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          className="md:hidden p-2 rounded-lg hover:bg-[var(--surface)] transition-colors"
          onClick={() => setMobileOpen(!mobileOpen)}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[var(--border)] bg-[var(--background)] px-6 py-4 space-y-2">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className={`block px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors ${pathname === link.href
                ? "bg-[var(--surface)] text-[var(--foreground)]"
                : "text-[var(--muted)] hover:text-[var(--foreground)]"
                }`}
            >
              {link.label}
            </Link>
          ))}
          <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]">
            <ThemeToggle />
            {session ? (
              <Link
                href={home.href}
                onClick={() => setMobileOpen(false)}
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-gradient-to-r from-blue-600 to-fuchsia-500 text-white"
              >
                {home.label}
              </Link>
            ) : (
              <Link
                href="/auth/signin"
                onClick={() => setMobileOpen(false)}
                className="text-sm font-semibold text-[var(--muted)] hover:text-[var(--foreground)]"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}

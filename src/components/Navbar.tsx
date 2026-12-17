"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Menu, X, Search, Heart } from "lucide-react";
import { ShopSettings } from "@/types/jewellery";

interface NavbarProps {
  settings: ShopSettings;
  wishlistCount?: number;
  onSearchClick?: () => void;
}

export default function Navbar({
  settings,
  wishlistCount = 0,
  onSearchClick,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { label: "Home", href: "/#home" },
    { label: "Collections", href: "/#collections" },
    { label: "Catalogue", href: "/#catalogue" },
    { label: "About", href: "/#about" },
    { label: "Contact", href: "/#contact" },
  ];

  const isDefaultName =
    settings.shopName.trim().toLowerCase() === "lakshmi narayan jewellers";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[#D6B45B]/30 bg-[#310D17]/95 backdrop-blur-md">
      <div className="mx-auto flex h-12 sm:h-14 max-w-7xl items-center justify-between px-3 sm:px-6 lg:px-8">
        {/* Left: Mobile Menu + LN Monogram + Desktop Nav */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className="flex md:hidden h-8 w-8 items-center justify-center rounded-full text-white hover:bg-[#4B101F] hover:text-[#D6B45B] transition-colors"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          <Link
            href="/"
            className="flex items-center gap-2 shrink-0"
            aria-label={settings.shopName}
          >
            {settings.logoUrl ? (
              <div className="h-8 w-8 sm:h-9 sm:w-9 overflow-hidden rounded-full bg-[#310D17]">
                <img
                  src={settings.logoUrl}
                  alt={settings.shopName}
                  className="h-full w-full object-cover scale-110"
                />
              </div>
            ) : (
              <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full border border-[#D6B45B]/60 bg-[#4B101F]/70 text-[#D6B45B] font-serif text-xs font-semibold tracking-wider">
                LN
              </div>
            )}
          </Link>

          <nav className="hidden lg:flex items-center gap-5 ml-3" aria-label="Primary">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                className="text-xs uppercase tracking-wider font-medium text-[#F5EBDD]/80 hover:text-[#D6B45B] transition-colors"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Center: Brand Wordmark */}
        <Link
          href="/"
          className="flex flex-col items-center text-center min-w-0 px-2 group leading-tight"
        >
          <span className="truncate font-serif text-xs sm:text-base font-semibold uppercase tracking-[0.14em] text-[#D6B45B] group-hover:text-[#e7ca77] transition-colors">
            {isDefaultName ? "LAKSHMI NARAYAN" : settings.shopName}
          </span>
          <div className="flex items-center gap-1.5 text-[8px] sm:text-[9px] uppercase tracking-[0.3em] text-[#D6B45B]/85">
            <span className="hidden xs:inline-block h-px w-4 sm:w-7 bg-[#D6B45B]/45" />
            <span>✦ JEWELLERS ✦</span>
            <span className="hidden xs:inline-block h-px w-4 sm:w-7 bg-[#D6B45B]/45" />
          </div>
        </Link>

        {/* Right: Search & Wishlist Icons */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {onSearchClick ? (
            <button
              type="button"
              onClick={onSearchClick}
              aria-label="Search jewellery catalogue"
              className="flex h-9 w-9 items-center justify-center rounded-full text-white hover:bg-[#4B101F] hover:text-[#D6B45B] transition-colors cursor-pointer"
            >
              <Search className="h-[18px] w-[18px]" />
            </button>
          ) : (
            <Link
              href="/#catalogue"
              aria-label="Search jewellery catalogue"
              className="flex h-9 w-9 items-center justify-center rounded-full text-white hover:bg-[#4B101F] hover:text-[#D6B45B] transition-colors"
            >
              <Search className="h-[18px] w-[18px]" />
            </Link>
          )}

          <Link
            href="/wishlist"
            aria-label="Saved wishlist"
            className="relative flex h-9 w-9 items-center justify-center rounded-full text-white hover:bg-[#4B101F] hover:text-[#D6B45B] transition-colors"
          >
            <Heart className="h-[18px] w-[18px]" />
            {wishlistCount > 0 && (
              <span className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#D6B45B] px-1 text-[10px] font-bold text-[#17110F]">
                {wishlistCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* Mobile & Tablet Nav Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#D6B45B]/20 bg-[#241A17] px-4 py-3">
          <nav className="flex flex-col space-y-1" aria-label="Mobile Navigation">
            {navLinks.map((link) => (
              <Link
                key={link.label}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-[#F5EBDD] hover:bg-[#310D17] hover:text-[#D6B45B] transition-colors"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/wishlist"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-[#F5EBDD] hover:bg-[#310D17] hover:text-[#D6B45B] transition-colors flex items-center justify-between"
            >
              <span>Saved Wishlist</span>
              {wishlistCount > 0 && (
                <span className="rounded-full bg-[#D6B45B]/20 px-2 py-0.5 text-xs text-[#D6B45B]">
                  {wishlistCount}
                </span>
              )}
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}

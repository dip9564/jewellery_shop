"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, MessageCircle, Scale } from "lucide-react";
import { JewelleryProduct, ShopSettings, StockStatus } from "@/types/jewellery";
import {
  buildProductWhatsAppMessage,
  buildWhatsAppHref,
  formatApproxWeight,
} from "@/lib/whatsapp";
import { logEnquiryClick } from "@/lib/firestore";

interface ProductCardProps {
  product: JewelleryProduct;
  settings: ShopSettings;
  isWishlisted: boolean;
  onToggleWishlist: (id: string) => void;
}

const STATUS_BADGE: Record<
  StockStatus,
  { label: string; className: string }
> = {
  available: {
    label: "Available",
    className: "bg-emerald-950/90 text-emerald-300 border-emerald-500/30",
  },
  reserved: {
    label: "Reserved",
    className: "bg-amber-950/90 text-amber-300 border-amber-500/30",
  },
  sold: {
    label: "Sold",
    className: "bg-rose-950/90 text-rose-300 border-rose-500/30",
  },
  unavailable: {
    label: "Temporarily Unavailable",
    className: "bg-stone-900/90 text-stone-300 border-stone-500/30",
  },
};

export default function ProductCard({
  product,
  settings,
  isWishlisted,
  onToggleWishlist,
}: ProductCardProps) {
  const imageSrc =
    product.thumbnailUrls?.[0] || product.imageUrls?.[0] || "/images/cat-gold.jpg";
  const badge = STATUS_BADGE[product.status] ?? STATUS_BADGE.available;
  const weightText = formatApproxWeight(product);

  const [origin, setOrigin] = useState("");

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      setOrigin(window.location.origin);
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  const productUrl = origin
    ? `${origin}/product/${product.id}`
    : `/product/${product.id}`;

  const whatsappHref = buildWhatsAppHref(
    settings.whatsappNumber,
    buildProductWhatsAppMessage(product, settings.shopName, productUrl)
  );

  const handleEnquiryClick = () => {
    void logEnquiryClick({
      productId: product.id,
      productCode: product.productCode,
      productName: product.name,
      category: product.category,
      source: "card",
    });
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[#D6B45B]/30 bg-[#340E18] transition-all duration-300 hover:border-[#D6B45B]/65">
      {/* Product Photo */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#1D070D]">
        <Link
          href={`/product/${product.id}`}
          className="block h-full w-full"
          aria-label={`View details for ${product.name}`}
        >
          <img
            src={imageSrc}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        {/* Status Badge */}
        <span
          className={`absolute left-2 top-2 rounded-full border px-2 py-0.5 text-[10px] font-medium backdrop-blur-sm ${badge.className}`}
        >
          {badge.label}
        </span>

        {/* Sample Tag if applicable */}
        {product.isSample && (
          <span className="absolute left-2 bottom-2 rounded bg-[#17110F]/80 px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-[#C6B9A9]">
            Sample
          </span>
        )}

        {/* Wishlist Toggle */}
        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={
            isWishlisted ? "Remove from wishlist" : "Save to wishlist"
          }
          className={`absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-sm transition-colors cursor-pointer ${
            isWishlisted
              ? "border-[#D6B45B] bg-[#4B101F] text-[#D6B45B]"
              : "border-[#D6B45B]/30 bg-[#17110F]/70 text-[#F5EBDD] hover:border-[#D6B45B]"
          }`}
        >
          <Heart
            className="h-3.5 w-3.5"
            fill={isWishlisted ? "currentColor" : "none"}
          />
        </button>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] uppercase tracking-wider text-[#D6B45B]">
          <span className="truncate">{product.category}</span>
          <span className="shrink-0 font-mono text-[#C6B9A9]">
            {product.productCode}
          </span>
        </div>

        <Link
          href={`/product/${product.id}`}
          className="mt-1.5 block"
        >
          <h3 className="line-clamp-2 font-serif text-sm sm:text-base font-semibold leading-snug text-[#F5EBDD] group-hover:text-[#D6B45B] transition-colors">
            {product.name}
          </h3>
        </Link>

        {product.purity && product.purity !== "Not Applicable" && (
          <p className="mt-1 text-[11px] sm:text-xs text-[#C6B9A9]">
            Purity: <span className="text-[#F5EBDD]">{product.purity}</span>
          </p>
        )}

        {/* Approximate Weight (No Prices) */}
        <div className="mt-2 flex items-start gap-1.5 text-[11px] leading-snug text-[#C6B9A9]">
          <Scale className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D6B45B]" />
          <p>{weightText}</p>
        </div>

        <div className="mt-auto pt-3">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleEnquiryClick}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#D6B45B] px-2 sm:px-3 py-2 text-[11px] sm:text-xs font-semibold text-[#17110F] hover:bg-[#e2c574] transition-colors whitespace-nowrap"
          >
            <MessageCircle className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Enquire on WhatsApp</span>
          </a>
        </div>
      </div>
    </article>
  );
}

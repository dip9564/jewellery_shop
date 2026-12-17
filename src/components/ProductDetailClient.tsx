"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Heart,
  MapPin,
  MessageCircle,
  Scale,
  Share2,
  Check,
  ShieldAlert,
} from "lucide-react";
import {
  CategoryItem,
  JewelleryProduct,
  ShopSettings,
  StockStatus,
} from "@/types/jewellery";
import { DEFAULT_CATEGORIES, DEFAULT_SHOP_SETTINGS } from "@/lib/constants";
import {
  fetchCategories,
  fetchProductById,
  fetchShopSettings,
  logEnquiryClick,
} from "@/lib/firestore";
import {
  buildProductWhatsAppMessage,
  buildWhatsAppHref,
} from "@/lib/whatsapp";
import { useWishlist } from "@/lib/useWishlist";
import Navbar from "./Navbar";
import Footer from "./Footer";

const STATUS_LABEL: Record<StockStatus, { label: string; style: string }> = {
  available: {
    label: "Available at Showroom",
    style: "bg-emerald-950/80 text-emerald-300 border-emerald-500/30",
  },
  reserved: {
    label: "Reserved",
    style: "bg-amber-950/80 text-amber-300 border-amber-500/30",
  },
  sold: {
    label: "Sold",
    style: "bg-rose-950/80 text-rose-300 border-rose-500/30",
  },
  unavailable: {
    label: "Temporarily Unavailable",
    style: "bg-stone-900/80 text-stone-300 border-stone-500/30",
  },
};

export default function ProductDetailClient({ productId }: { productId: string }) {
  const [product, setProduct] = useState<JewelleryProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<ShopSettings>(DEFAULT_SHOP_SETTINGS);
  const [categories, setCategories] =
    useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      setOrigin(window.location.origin);
    });
    return () => window.cancelAnimationFrame(id);
  }, []);

  const { wishlistIds, toggleWishlist, isWishlisted } = useWishlist();

  useEffect(() => {
    let mounted = true;
    async function load() {
      setLoading(true);
      const [prod, loadedSettings, loadedCats] = await Promise.all([
        fetchProductById(productId),
        fetchShopSettings(),
        fetchCategories(),
      ]);
      if (!mounted) return;
      setProduct(prod);
      setSettings(loadedSettings);
      setCategories(loadedCats);
      setLoading(false);
    }
    void load();
    return () => {
      mounted = false;
    };
  }, [productId]);

  const handleShare = async () => {
    if (!product || typeof window === "undefined") return;
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${product.name} | ${settings.shopName}`,
          text: `Explore ${product.name} (${product.productCode}) at ${settings.shopName}`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-[#17110F]">
        <Navbar settings={settings} wishlistCount={wishlistIds.length} />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-2 animate-pulse">
            <div className="aspect-[4/3] rounded-2xl bg-[#241A17]" />
            <div className="space-y-4">
              <div className="h-6 w-1/3 rounded bg-[#241A17]" />
              <div className="h-10 w-3/4 rounded bg-[#241A17]" />
              <div className="h-28 w-full rounded bg-[#241A17]" />
            </div>
          </div>
        </main>
        <Footer settings={settings} categories={categories} />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex flex-col bg-[#17110F]">
        <Navbar settings={settings} wishlistCount={wishlistIds.length} />
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-20 text-center">
          <h1 className="font-serif text-3xl font-semibold text-[#F5EBDD]">
            Jewellery Piece Not Found
          </h1>
          <p className="mt-3 text-sm text-[#C6B9A9]">
            This item may have been removed or its link is no longer active.
          </p>
          <Link
            href="/#catalogue"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#D6B45B] px-6 py-2.5 text-sm font-semibold text-[#17110F]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Catalogue</span>
          </Link>
        </main>
        <Footer settings={settings} categories={categories} />
      </div>
    );
  }

  const images =
    product.imageUrls && product.imageUrls.length > 0
      ? product.imageUrls
      : ["/images/cat-gold.jpg"];
  const activeImage = images[activeImageIdx] || images[0];
  const statusInfo = STATUS_LABEL[product.status] ?? STATUS_LABEL.available;

  const productUrl = origin
    ? `${origin}/product/${product.id}`
    : `/product/${product.id}`;

  const whatsappHref = buildWhatsAppHref(
    settings.whatsappNumber,
    buildProductWhatsAppMessage(product, settings.shopName, productUrl)
  );

  const wishlisted = isWishlisted(product.id);

  const hasAnyWeight =
    (product.grossWeight !== null && product.grossWeight > 0) ||
    (product.netMaterialWeight !== null && product.netMaterialWeight > 0) ||
    (product.stoneWeight !== null && product.stoneWeight > 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#17110F]">
      <Navbar settings={settings} wishlistCount={wishlistIds.length} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-10 lg:px-8 pb-24 sm:pb-12">
        <div className="mb-6 flex items-center justify-between gap-4">
          <Link
            href="/#catalogue"
            className="inline-flex items-center gap-2 text-xs sm:text-sm text-[#C6B9A9] hover:text-[#D6B45B] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Catalogue</span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D6B45B]/30 bg-[#241A17] px-3.5 py-1.5 text-xs text-[#F5EBDD] hover:border-[#D6B45B] cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Link Copied</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5 text-[#D6B45B]" />
                  <span>Share</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-label={wishlisted ? "Remove from wishlist" : "Save to wishlist"}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs transition-colors cursor-pointer ${
                wishlisted
                  ? "border-[#D6B45B] bg-[#4B101F] text-[#D6B45B]"
                  : "border-[#D6B45B]/30 bg-[#241A17] text-[#F5EBDD] hover:border-[#D6B45B]"
              }`}
            >
              <Heart
                className="h-3.5 w-3.5"
                fill={wishlisted ? "currentColor" : "none"}
              />
              <span>{wishlisted ? "Saved" : "Save"}</span>
            </button>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left: Multi-image Gallery */}
          <div className="lg:col-span-6 space-y-3">
            <div className="overflow-hidden rounded-2xl border border-[#D6B45B]/25 bg-[#241A17] aspect-[4/3]">
              <img
                src={activeImage}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            </div>

            {images.length > 1 && (
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                {images.map((url, idx) => (
                  <button
                    key={`${url}-${idx}`}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border transition-all cursor-pointer ${
                      idx === activeImageIdx
                        ? "border-[#D6B45B] ring-1 ring-[#D6B45B]"
                        : "border-[#D6B45B]/20 opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={url}
                      alt={`${product.name} view ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Specifications & Enquiry (NO PRICES) */}
          <div className="lg:col-span-6 flex flex-col">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-[#D6B45B]/30 bg-[#310D17] px-3 py-1 text-[11px] font-medium uppercase tracking-wider text-[#D6B45B]">
                {product.category}
              </span>
              {product.jewelleryType && (
                <span className="rounded-full border border-[#D6B45B]/20 bg-[#241A17] px-3 py-1 text-[11px] text-[#C6B9A9]">
                  {product.jewelleryType}
                </span>
              )}
              <span
                className={`rounded-full border px-3 py-1 text-[11px] font-medium ${statusInfo.style}`}
              >
                {statusInfo.label}
              </span>
            </div>

            <h1 className="mt-4 font-serif text-2xl font-semibold text-[#F5EBDD] sm:text-4xl">
              {product.name}
            </h1>

            <p className="mt-2 font-mono text-xs sm:text-sm text-[#D6B45B]">
              Product Code: {product.productCode}
            </p>

            {product.description && (
              <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#C6B9A9]">
                {product.description}
              </p>
            )}

            {/* Specifications Table */}
            <div className="mt-6 rounded-2xl border border-[#D6B45B]/20 bg-[#241A17] p-4 sm:p-5">
              <div className="mb-3 flex items-center gap-2 border-b border-[#D6B45B]/15 pb-2.5">
                <Scale className="h-4 w-4 text-[#D6B45B]" />
                <h2 className="font-serif text-base font-semibold text-[#F5EBDD]">
                  Material &amp; Approximate Weight
                </h2>
              </div>

              <dl className="grid grid-cols-2 gap-3 text-xs sm:text-sm">
                <div>
                  <dt className="text-[#C6B9A9]">Material</dt>
                  <dd className="mt-0.5 font-medium text-[#F5EBDD]">
                    {product.material || product.category}
                  </dd>
                </div>

                {product.purity && product.purity !== "Not Applicable" && (
                  <div>
                    <dt className="text-[#C6B9A9]">Purity</dt>
                    <dd className="mt-0.5 font-medium text-[#F5EBDD]">
                      {product.purity}
                    </dd>
                  </div>
                )}

                {hasAnyWeight ? (
                  <>
                    {product.grossWeight !== null && product.grossWeight > 0 && (
                      <div>
                        <dt className="text-[#C6B9A9]">Approx. Gross Weight</dt>
                        <dd className="mt-0.5 font-medium text-[#F5EBDD]">
                          {product.grossWeight} g
                        </dd>
                      </div>
                    )}

                    {product.netMaterialWeight !== null &&
                      product.netMaterialWeight > 0 && (
                        <div>
                          <dt className="text-[#C6B9A9]">
                            Approx. Net {product.material || "Material"} Weight
                          </dt>
                          <dd className="mt-0.5 font-medium text-[#F5EBDD]">
                            {product.netMaterialWeight} g
                          </dd>
                        </div>
                      )}

                    {product.stoneWeight !== null && product.stoneWeight > 0 && (
                      <div>
                        <dt className="text-[#C6B9A9]">
                          Approx.{" "}
                          {product.category === "Diamond"
                            ? "Diamond"
                            : "Stone"}{" "}
                          Weight
                        </dt>
                        <dd className="mt-0.5 font-medium text-[#F5EBDD]">
                          {product.stoneWeight} ct
                        </dd>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="col-span-2">
                    <dt className="text-[#C6B9A9]">Weight Information</dt>
                    <dd className="mt-0.5 font-medium text-[#F5EBDD]">
                      Weight information available on enquiry.
                    </dd>
                  </div>
                )}
              </dl>

              <p className="mt-4 flex items-start gap-2 rounded-lg bg-[#17110F]/70 p-2.5 text-[11px] leading-relaxed text-[#C6B9A9]">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D6B45B]" />
                <span>
                  Listed weights are approximate and not guaranteed. Final
                  material weight inspection and pricing are conducted in person
                  at our showroom.
                </span>
              </p>
            </div>

            {/* Primary Actions */}
            <div className="mt-6 flex flex-col sm:flex-row gap-3">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  void logEnquiryClick({
                    productId: product.id,
                    productCode: product.productCode,
                    productName: product.name,
                    category: product.category,
                    source: "detail",
                  })
                }
                className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#D6B45B] px-6 py-3.5 text-sm font-semibold text-[#17110F] hover:bg-[#e2c574] transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Enquire on WhatsApp</span>
              </a>

              <a
                href={
                  settings.googleMapsUrl?.trim() ||
                  DEFAULT_SHOP_SETTINGS.googleMapsUrl
                }
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-full border border-[#D6B45B]/45 bg-[#4B101F] px-6 py-3.5 text-sm font-medium text-[#F5EBDD] hover:bg-[#310D17] transition-colors"
              >
                <MapPin className="h-4 w-4 text-[#D6B45B]" />
                <span>Visit Showroom</span>
              </a>
            </div>
          </div>
        </div>
      </main>

      {/* Sticky Mobile WhatsApp Bar */}
      <div className="fixed bottom-0 inset-x-0 z-30 border-t border-[#D6B45B]/25 bg-[#17110F]/95 px-4 py-3 backdrop-blur-md sm:hidden">
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#D6B45B] py-3 text-sm font-semibold text-[#17110F]"
        >
          <MessageCircle className="h-4 w-4" />
          <span>Enquire on WhatsApp ({product.productCode})</span>
        </a>
      </div>

      <Footer settings={settings} categories={categories} />
    </div>
  );
}

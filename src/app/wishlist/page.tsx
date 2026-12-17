"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Heart } from "lucide-react";
import { CategoryItem, JewelleryProduct, ShopSettings } from "@/types/jewellery";
import {
  DEFAULT_CATEGORIES,
  DEFAULT_SHOP_SETTINGS,
  SAMPLE_PRODUCTS,
} from "@/lib/constants";
import {
  fetchCategories,
  fetchProducts,
  fetchShopSettings,
} from "@/lib/firestore";
import { useWishlist } from "@/lib/useWishlist";
import Navbar from "@/components/Navbar";
import ProductCard from "@/components/ProductCard";
import Footer from "@/components/Footer";

export default function WishlistPage() {
  const [settings, setSettings] = useState<ShopSettings>(DEFAULT_SHOP_SETTINGS);
  const [categories, setCategories] =
    useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const [products, setProducts] = useState<JewelleryProduct[]>(SAMPLE_PRODUCTS);
  const { wishlistIds, toggleWishlist, isWishlisted } = useWishlist();

  useEffect(() => {
    let mounted = true;
    async function load() {
      const [s, c, p] = await Promise.all([
        fetchShopSettings(),
        fetchCategories(),
        fetchProducts(false),
      ]);
      if (!mounted) return;
      setSettings(s);
      setCategories(c);
      setProducts(p.products);
    }
    void load();
    return () => {
      mounted = false;
    };
  }, []);

  const savedProducts = useMemo(
    () => products.filter((p) => wishlistIds.includes(p.id)),
    [products, wishlistIds]
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#17110F]">
      <Navbar settings={settings} wishlistCount={wishlistIds.length} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="mb-8 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link
              href="/#catalogue"
              className="inline-flex items-center gap-1.5 text-xs text-[#C6B9A9] hover:text-[#D6B45B]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Catalogue</span>
            </Link>
            <h1 className="mt-2 font-serif text-2xl font-semibold text-[#F5EBDD] sm:text-3xl">
              Your Saved Jewellery
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-[#C6B9A9]">
              Saved pieces are stored locally on this device — no account required.
            </p>
          </div>
        </div>

        {savedProducts.length === 0 ? (
          <div className="rounded-2xl border border-[#D6B45B]/20 bg-[#241A17] px-6 py-16 text-center">
            <Heart className="mx-auto h-10 w-10 text-[#D6B45B]/50" />
            <h2 className="mt-4 font-serif text-xl text-[#F5EBDD]">
              No Saved Pieces Yet
            </h2>
            <p className="mt-2 text-sm text-[#C6B9A9]">
              Tap the heart icon on any piece in our catalogue to keep it handy for your showroom visit.
            </p>
            <Link
              href="/#catalogue"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#D6B45B] px-6 py-2.5 text-sm font-semibold text-[#17110F]"
            >
              Explore Catalogue
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 sm:gap-5">
            {savedProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                settings={settings}
                isWishlisted={isWishlisted(product.id)}
                onToggleWishlist={toggleWishlist}
              />
            ))}
          </div>
        )}
      </main>

      <Footer settings={settings} categories={categories} />
    </div>
  );
}

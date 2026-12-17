"use client";

import React, { useEffect, useRef, useState } from "react";
import { MessageCircle } from "lucide-react";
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
import { buildGeneralWhatsAppMessage, buildWhatsAppHref } from "@/lib/whatsapp";
import { useWishlist } from "@/lib/useWishlist";
import Navbar from "./Navbar";
import HeroSection from "./HeroSection";
import CategorySection from "./CategorySection";
import CatalogueSection from "./CatalogueSection";
import AboutSection from "./AboutSection";
import ContactSection from "./ContactSection";
import Footer from "./Footer";

export default function ShowroomClient() {
  const [settings, setSettings] = useState<ShopSettings>(DEFAULT_SHOP_SETTINGS);
  const [categories, setCategories] =
    useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const [products, setProducts] = useState<JewelleryProduct[]>(SAMPLE_PRODUCTS);
  const [isSampleData, setIsSampleData] = useState<boolean>(true);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [showWhatsAppLabel, setShowWhatsAppLabel] = useState<boolean>(true);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const { wishlistIds, toggleWishlist, isWishlisted } = useWishlist();

  useEffect(() => {
    let lastScrollY = window.scrollY;
    const handleScroll = () => {
      const currentY = window.scrollY;
      if (currentY <= 12) {
        setShowWhatsAppLabel(true);
      } else if (currentY > lastScrollY + 6) {
        // Scrolling down -> icon only
        setShowWhatsAppLabel(false);
      } else if (currentY < lastScrollY - 6) {
        // Scrolling up -> icon + WhatsApp
        setShowWhatsAppLabel(true);
      }
      lastScrollY = currentY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    let mounted = true;

    async function loadShowroom() {
      const [loadedSettings, loadedCategories, loadedProducts] =
        await Promise.all([
          fetchShopSettings(),
          fetchCategories(),
          fetchProducts(false),
        ]);
      if (!mounted) return;
      setSettings(loadedSettings);
      setCategories(loadedCategories);
      setProducts(loadedProducts.products);
      setIsSampleData(loadedProducts.isSampleData);

      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search);
        const catParam = params.get("category");
        if (catParam) {
          setSelectedCategory(catParam);
        }
      }
    }

    void loadShowroom();
    return () => {
      mounted = false;
    };
  }, []);

  const scrollToCatalogue = () => {
    const el = document.getElementById("catalogue");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleSelectCategory = (categoryName: string) => {
    setSelectedCategory(categoryName);
    scrollToCatalogue();
  };

  const handleSearchIconClick = () => {
    scrollToCatalogue();
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 350);
  };

  const floatingWhatsAppHref = buildWhatsAppHref(
    settings.whatsappNumber,
    buildGeneralWhatsAppMessage(settings.shopName)
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#17110F]">
      <Navbar
        settings={settings}
        wishlistCount={wishlistIds.length}
        onSearchClick={handleSearchIconClick}
      />

      <main className="flex-1">
        <HeroSection
          settings={settings}
          onExploreClick={scrollToCatalogue}
          onDecorationsClick={() => handleSelectCategory("Decorations")}
        />

        <CategorySection
          categories={categories}
          selectedCategory={selectedCategory}
          onSelectCategory={handleSelectCategory}
        />

        <CatalogueSection
          products={products}
          categories={categories}
          settings={settings}
          isSampleData={isSampleData}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          isWishlisted={isWishlisted}
          onToggleWishlist={toggleWishlist}
          searchInputRef={searchInputRef}
        />

        <AboutSection settings={settings} />

        <ContactSection settings={settings} />
      </main>

      <Footer settings={settings} categories={categories} />

      {/* Mobile Sticky WhatsApp Button (expands on load/scroll-up, icon-only on scroll-down) */}
      <a
        href={floatingWhatsAppHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Enquire on WhatsApp"
        className={`fixed bottom-4 right-4 z-30 flex items-center justify-center rounded-full bg-[#4B101F] border border-[#D6B45B]/60 py-3 text-xs font-semibold text-[#F5EBDD] shadow-lg hover:bg-[#310D17] transition-all duration-300 sm:hidden ${
          showWhatsAppLabel ? "px-4" : "px-3"
        }`}
      >
        <MessageCircle className="h-4 w-4 shrink-0 text-[#D6B45B]" />
        <span
          className={`overflow-hidden whitespace-nowrap transition-all duration-300 ${
            showWhatsAppLabel ? "ml-2 max-w-[90px] opacity-100" : "ml-0 max-w-0 opacity-0"
          }`}
        >
          WhatsApp
        </span>
      </a>
    </div>
  );
}

"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Search,
  SlidersHorizontal,
  X,
  RotateCcw,
  Sparkles,
  ArrowRight,
  ChevronUp,
} from "lucide-react";
import { CategoryItem, JewelleryProduct, ShopSettings } from "@/types/jewellery";
import { JEWELLERY_TYPES, PURITY_OPTIONS, WEIGHT_RANGES } from "@/lib/constants";
import ProductCard from "./ProductCard";

interface CatalogueSectionProps {
  products: JewelleryProduct[];
  categories: CategoryItem[];
  settings: ShopSettings;
  isSampleData: boolean;
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  isWishlisted: (id: string) => boolean;
  onToggleWishlist: (id: string) => void;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
}

const PAGE_SIZE = 12;

export default function CatalogueSection({
  products,
  categories,
  settings,
  isSampleData,
  selectedCategory,
  onSelectCategory,
  isWishlisted,
  onToggleWishlist,
  searchInputRef,
}: CatalogueSectionProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [purityFilter, setPurityFilter] = useState("all");
  const [weightFilter, setWeightFilter] = useState("all");
  const [featuredOnly, setFeaturedOnly] = useState(true);
  const [showAllFilterPills, setShowAllFilterPills] = useState(false);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Debounce search query (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim().toLowerCase());
      setVisibleCount(PAGE_SIZE);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Filter out sold items unless showSoldInCatalogue is enabled
  const baseProducts = useMemo(() => {
    if (settings.showSoldInCatalogue) return products;
    return products.filter((p) => p.status !== "sold");
  }, [products, settings.showSoldInCatalogue]);

  const hasFeaturedItems = useMemo(
    () => baseProducts.some((p) => p.featured),
    [baseProducts]
  );

  const filteredProducts = useMemo(() => {
    const matchesCollection = (p: JewelleryProduct, selected: string): boolean => {
      const sel = selected.toLowerCase();
      const cat = (p.category || "").toLowerCase();
      const type = (p.jewelleryType || "").toLowerCase();
      if (cat === sel || type === sel) return true;
      if (sel === "necklaces" && (type === "necklace" || type === "choker")) return true;
      if (sel === "bridal jewellery" && (cat === "bridal" || type === "bridal set")) return true;
      if (sel === "earrings" && (type === "earrings" || type === "jhumka")) return true;
      if (sel === "bangles" && (type === "bangles" || type === "kangan")) return true;
      if (sel === "rings" && type === "ring") return true;
      return false;
    };

    const list = baseProducts.filter((p) => {
      if (
        selectedCategory !== "all" &&
        !matchesCollection(p, selectedCategory)
      ) {
        return false;
      }

      if (
        featuredOnly &&
        hasFeaturedItems &&
        selectedCategory === "all" &&
        !debouncedQuery &&
        !p.featured
      ) {
        return false;
      }

      if (purityFilter !== "all" && p.purity !== purityFilter) {
        return false;
      }

      if (weightFilter !== "all") {
        const refWeight = p.netMaterialWeight ?? p.grossWeight;
        if (refWeight === null || refWeight === undefined) return false;
        if (weightFilter === "under-10" && refWeight >= 10) return false;
        if (weightFilter === "10-25" && (refWeight < 10 || refWeight > 25))
          return false;
        if (weightFilter === "25-50" && (refWeight <= 25 || refWeight > 50))
          return false;
        if (weightFilter === "over-50" && refWeight <= 50) return false;
      }

      if (debouncedQuery) {
        const haystack = [
          p.name,
          p.productCode,
          p.category,
          p.jewelleryType,
          p.material,
          p.purity,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(debouncedQuery)) return false;
      }

      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    return sorted;
  }, [
    baseProducts,
    selectedCategory,
    featuredOnly,
    hasFeaturedItems,
    purityFilter,
    weightFilter,
    debouncedQuery,
  ]);

  const hasActiveFilters =
    selectedCategory !== "all" ||
    purityFilter !== "all" ||
    weightFilter !== "all" ||
    featuredOnly ||
    debouncedQuery !== "";

  const clearAllFilters = () => {
    setSearchQuery("");
    setDebouncedQuery("");
    onSelectCategory("all");
    setPurityFilter("all");
    setWeightFilter("all");
    setFeaturedOnly(false);
  };

  const visibleProducts = filteredProducts.slice(0, visibleCount);
  const canLoadMore = visibleCount < filteredProducts.length;

  const activeCategoryNames = categories
    .filter((c) => c.active !== false)
    .map((c) => c.name);

  const filterPillOptions = useMemo(() => {
    const normalizeKey = (label: string): string => {
      const lower = label.trim().toLowerCase();
      if (lower === "bridal set" || lower === "bridal") return "bridal jewellery";
      if (lower.endsWith("s") && lower !== "earrings" && lower !== "bangles") {
        return lower.slice(0, -1);
      }
      return lower;
    };

    const seen = new Set<string>();
    const combined: string[] = [];
    for (const label of [...activeCategoryNames, ...JEWELLERY_TYPES]) {
      const key = normalizeKey(label);
      if (!seen.has(key)) {
        seen.add(key);
        combined.push(label);
      }
    }
    return combined;
  }, [activeCategoryNames]);

  return (
    <section
      id="catalogue"
      className="bg-gradient-to-b from-[#2A0A12] via-[#22080E] to-[#1A070C] border-t border-[#D6B45B]/20"
    >
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#D6B45B]">
            Showroom Inventory
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-[#F5EBDD] sm:text-3xl">
            Jewellery Catalogue
          </h2>
          <p className="mt-1 text-xs text-[#C6B9A9]">
            All material weights shown are approximate. Final weight verification and pricing take place in person at our showroom.
          </p>
        </div>

        <div className="text-xs sm:text-sm text-[#C6B9A9]">
          Showing{" "}
          <span className="font-semibold text-[#D6B45B]">
            {filteredProducts.length}
          </span>{" "}
          {filteredProducts.length === 1 ? "piece" : "pieces"}
        </div>
      </div>

      {isSampleData && (
        <div className="mb-6 rounded-xl border border-[#D6B45B]/30 bg-[#310D17]/50 px-4 py-2.5 text-xs text-[#F5EBDD]">
          Displaying sample showroom pieces for preview.
        </div>
      )}

      {/* Search & Controls Bar */}
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Search Input */}
        <div className="relative flex-1 max-w-xl">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#D6B45B]" />
          <input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, product code (e.g. LN-G-1025), category or type..."
            aria-label="Search jewellery catalogue"
            className="w-full rounded-full border border-[#D6B45B]/35 bg-[#340E18] py-2.5 pl-10 pr-4 text-sm text-[#F5EBDD] placeholder:text-[#C6B9A9]/60 focus:border-[#D6B45B] focus:outline-none"
          />
        </div>

        {/* Featured, Mobile Filter Trigger & View All Toggle */}
        <div className="flex items-center justify-start gap-2.5 sm:justify-end w-full lg:w-auto">
          <button
            type="button"
            onClick={() => {
              const next = !featuredOnly;
              setFeaturedOnly(next);
              if (next) {
                onSelectCategory("all");
              }
            }}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
              featuredOnly && selectedCategory === "all"
                ? "border-[#D6B45B] bg-[#4B101F] text-[#D6B45B]"
                : "border-[#D6B45B]/30 bg-[#340E18] text-[#F5EBDD]/85 hover:border-[#D6B45B]"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Featured</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="inline-flex lg:hidden items-center gap-1.5 rounded-full border border-[#D6B45B]/40 bg-[#4B101F]/80 px-3.5 py-2 text-xs font-medium text-[#F5EBDD] hover:border-[#D6B45B] transition-colors cursor-pointer"
          >
            <span>Filters</span>
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#D6B45B]" />
          </button>

          <button
            type="button"
            onClick={() => setShowAllFilterPills((prev) => !prev)}
            className="ml-auto lg:ml-2 inline-flex items-center gap-1 text-xs font-medium text-[#D6B45B] hover:text-[#f0d484] transition-colors cursor-pointer"
          >
            {showAllFilterPills ? (
              <>
                <span>Show Less</span>
                <ChevronUp className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                <span>View All</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Category Pills (Single-row scroll by default, wrapped grid when View All is clicked) */}
      <div
        className={`mb-5 flex items-center gap-2 ${
          showAllFilterPills
            ? "flex-wrap"
            : "no-scrollbar overflow-x-auto pb-1"
        }`}
      >
        <button
          type="button"
          onClick={() => {
            onSelectCategory("all");
            setFeaturedOnly(false);
          }}
          className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            selectedCategory === "all" && !featuredOnly
              ? "bg-[#D6B45B] text-[#17110F]"
              : "border border-[#D6B45B]/25 bg-[#340E18] text-[#F5EBDD]/85 hover:border-[#D6B45B]"
          }`}
        >
          All
        </button>
        {filterPillOptions.map((name) => (
          <button
            key={name}
            type="button"
            onClick={() => {
              onSelectCategory(name);
              setFeaturedOnly(false);
            }}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              selectedCategory.toLowerCase() === name.toLowerCase()
                ? "bg-[#D6B45B] text-[#17110F]"
                : "border border-[#D6B45B]/25 bg-[#340E18] text-[#F5EBDD]/85 hover:border-[#D6B45B]"
            }`}
          >
            {name}
          </button>
        ))}
      </div>

      {/* Desktop Inline Filter Row */}
      <div className="mb-8 hidden lg:flex items-center gap-3 rounded-xl border border-[#D6B45B]/20 bg-[#340E18]/80 p-3">
        <div className="flex items-center gap-2 text-xs text-[#D6B45B] font-medium px-1">
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Refine:</span>
        </div>

        <select
          value={purityFilter}
          onChange={(e) => setPurityFilter(e.target.value)}
          aria-label="Filter by purity"
          className="rounded-lg border border-[#D6B45B]/20 bg-[#17110F] px-3 py-1.5 text-xs text-[#F5EBDD] focus:border-[#D6B45B] focus:outline-none"
        >
          <option value="all">All Purities</option>
          {PURITY_OPTIONS.map((purity) => (
            <option key={purity} value={purity}>
              {purity}
            </option>
          ))}
        </select>

        <select
          value={weightFilter}
          onChange={(e) => setWeightFilter(e.target.value)}
          aria-label="Filter by approximate weight"
          className="rounded-lg border border-[#D6B45B]/20 bg-[#17110F] px-3 py-1.5 text-xs text-[#F5EBDD] focus:border-[#D6B45B] focus:outline-none"
        >
          {WEIGHT_RANGES.map((w) => (
            <option key={w.id} value={w.id}>
              {w.label}
            </option>
          ))}
        </select>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="ml-auto inline-flex items-center gap-1.5 rounded-lg border border-[#D6B45B]/30 px-3 py-1.5 text-xs text-[#D6B45B] hover:bg-[#4B101F] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Clear Filters</span>
          </button>
        )}
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFilterOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Filter Jewellery"
        >
          <div className="w-full max-w-md rounded-t-2xl sm:rounded-2xl border border-[#D6B45B]/30 bg-[#17110F] p-5">
            <div className="mb-4 flex items-center justify-between border-b border-[#D6B45B]/15 pb-3">
              <h3 className="font-serif text-lg font-semibold text-[#F5EBDD]">
                Filter Jewellery
              </h3>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                aria-label="Close filters"
                className="rounded-full p-1 text-[#C6B9A9] hover:text-[#F5EBDD]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#D6B45B]">
                  Purity
                </label>
                <select
                  value={purityFilter}
                  onChange={(e) => setPurityFilter(e.target.value)}
                  className="w-full rounded-lg border border-[#D6B45B]/25 bg-[#241A17] px-3 py-2.5 text-sm text-[#F5EBDD]"
                >
                  <option value="all">All Purities</option>
                  {PURITY_OPTIONS.map((purity) => (
                    <option key={purity} value={purity}>
                      {purity}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-[#D6B45B]">
                  Approximate Weight Range
                </label>
                <select
                  value={weightFilter}
                  onChange={(e) => setWeightFilter(e.target.value)}
                  className="w-full rounded-lg border border-[#D6B45B]/25 bg-[#241A17] px-3 py-2.5 text-sm text-[#F5EBDD]"
                >
                  {WEIGHT_RANGES.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  clearAllFilters();
                  setMobileFilterOpen(false);
                }}
                className="flex-1 rounded-full border border-[#D6B45B]/30 py-2.5 text-xs font-medium text-[#C6B9A9]"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="flex-1 rounded-full bg-[#D6B45B] py-2.5 text-xs font-semibold text-[#17110F]"
              >
                Show {filteredProducts.length} Pieces
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Product Grid or Empty State */}
      {visibleProducts.length === 0 ? (
        <div className="rounded-2xl border border-[#D6B45B]/25 bg-[#340E18] px-6 py-14 text-center">
          <p className="font-serif text-xl text-[#F5EBDD]">
            No matching jewellery pieces found
          </p>
          <p className="mt-2 text-sm text-[#C6B9A9]">
            Try adjusting your search keywords or clearing your active filters.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#D6B45B] px-5 py-2 text-xs font-semibold text-[#17110F] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Clear All Filters</span>
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 sm:gap-5">
            {visibleProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                settings={settings}
                isWishlisted={isWishlisted(product.id)}
                onToggleWishlist={onToggleWishlist}
              />
            ))}
          </div>

          {canLoadMore && (
            <div className="mt-10 text-center">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="inline-flex items-center gap-2 rounded-full border border-[#D6B45B]/50 bg-[#340E18] px-7 py-2.5 text-sm font-medium text-[#F5EBDD] hover:border-[#D6B45B] hover:bg-[#4B101F] transition-colors cursor-pointer"
              >
                Load More Pieces ({filteredProducts.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </>
      )}
      </div>
    </section>
  );
}

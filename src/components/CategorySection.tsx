"use client";

import React from "react";
import { ArrowRight } from "lucide-react";
import { CategoryItem } from "@/types/jewellery";

interface CategorySectionProps {
  categories: CategoryItem[];
  selectedCategory: string;
  onSelectCategory: (categoryName: string) => void;
}

export default function CategorySection({
  categories,
  selectedCategory,
  onSelectCategory,
}: CategorySectionProps) {
  const activeCategories = categories.filter((c) => c.active !== false);
  const firstRow = activeCategories.slice(0, 6);
  const secondRow = activeCategories.slice(6, 12);

  const renderCategoryRow = (items: CategoryItem[]) => (
    <div className="relative">
      <div className="no-scrollbar flex gap-3 overflow-x-auto snap-x snap-mandatory pr-10 lg:pr-0 lg:grid lg:grid-cols-6 lg:gap-4 lg:overflow-visible">
        {items.map((cat) => {
          const isSelected =
            selectedCategory.toLowerCase() === cat.name.toLowerCase();

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => onSelectCategory(cat.name)}
              className={`group relative shrink-0 w-[38vw] min-w-[136px] max-w-[175px] lg:w-auto lg:min-w-0 lg:max-w-none snap-start overflow-hidden rounded-xl border transition-all cursor-pointer ${
                isSelected
                  ? "border-[#D6B45B] ring-1 ring-[#D6B45B]"
                  : "border-[#D6B45B]/45 hover:border-[#D6B45B]"
              } bg-[#241A17]`}
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#17110F]">
                <img
                  src={cat.imageUrl || "/images/cat-gold.jpg"}
                  alt={cat.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                {/* Bottom gradient for crisp white/cream label */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#17110F]/90 via-[#17110F]/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 px-2 pb-2.5 pt-6 text-center">
                  <h3 className="truncate font-serif text-xs sm:text-sm font-medium text-[#F5EBDD] group-hover:text-[#D6B45B] transition-colors">
                    {cat.name}
                  </h3>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Subtle side fade + blur edge on mobile scroll */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 -left-4 w-5 bg-gradient-to-r from-[#310D17]/80 to-transparent lg:hidden"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 -right-4 w-9 bg-gradient-to-l from-[#310D17] via-[#310D17]/75 to-transparent backdrop-blur-[1.5px] lg:hidden"
      />
    </div>
  );

  return (
    <section
      id="collections"
      className="bg-[#310D17] border-b border-[#D6B45B]/20"
    >
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {/* Header Row: CURATED CATEGORIES + View All -> */}
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="text-xs sm:text-sm font-medium uppercase tracking-[0.22em] text-[#D6B45B]">
            Curated Categories
          </h2>
          <button
            type="button"
            onClick={() => onSelectCategory("all")}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#D6B45B] hover:text-[#f0d484] transition-colors cursor-pointer"
          >
            <span>View All</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* 2-Row Categories List */}
        <div className="space-y-3 sm:space-y-4">
          {renderCategoryRow(firstRow)}
          {secondRow.length > 0 && renderCategoryRow(secondRow)}
        </div>
      </div>
    </section>
  );
}

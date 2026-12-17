"use client";

import React from "react";
import { ArrowRight } from "lucide-react";
import { ShopSettings } from "@/types/jewellery";

interface HeroSectionProps {
  settings: ShopSettings;
  onExploreClick: () => void;
  onDecorationsClick: () => void;
}

export default function HeroSection({
  settings,
  onExploreClick,
  onDecorationsClick,
}: HeroSectionProps) {
  const heroSrc =
    settings.heroImageUrl && settings.heroImageUrl !== "/images/hero-bridal.jpg"
      ? settings.heroImageUrl
      : "/images/hero-bridal-v2.jpg";

  return (
    <section
      id="home"
      className="relative flex min-h-[460px] sm:min-h-[560px] lg:min-h-[620px] items-end lg:items-center overflow-hidden bg-[#4B101F] border-b-2 border-[#D6B45B]/65"
    >
      {/* Background Hero Image — Luminous Deep Burgundy Studio Portrait */}
      <div className="absolute inset-0">
        <img
          src={heroSrc}
          alt="Lakshmi Narayan Jewellers traditional Indian bridal gold jewellery"
          className="h-full w-full object-cover object-top brightness-[1.04] contrast-[1.08] saturate-[1.06]"
        />
        {/* Soft warm champagne highlight around portrait & jewellery */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_55%_30%,rgba(214,180,91,0.12),transparent_55%)]" />
        {/* Bottom-only vignette so face & necklace stay crisp and glowing */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#17110F]/88 via-[#17110F]/20 via-35% to-transparent" />
        {/* Gentle left-side burgundy fade on desktop */}
        <div className="hidden lg:block absolute inset-0 bg-gradient-to-r from-[#310D17]/70 via-[#4B101F]/15 to-transparent" />
      </div>

      {/* Content Container — Lower-anchored so face & necklace stay clear */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-7 pt-52 sm:px-6 sm:pb-12 sm:pt-64 lg:px-8 lg:py-20">
        <div className="max-w-xl">
          <h1 className="font-serif text-[1.75rem] font-semibold leading-[1.12] tracking-tight text-[#F5EBDD] drop-shadow-sm sm:text-5xl lg:text-[3.4rem]">
            {settings.tagline}
          </h1>

          <p className="mt-2.5 max-w-lg text-xs leading-relaxed text-[#F5EBDD]/90 sm:text-base">
            {settings.heroDescription}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={onExploreClick}
              className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-[#D6B45B] px-4 py-2 sm:px-6 sm:py-3 text-xs sm:text-sm font-semibold text-[#17110F] hover:bg-[#e2c574] transition-colors cursor-pointer"
            >
              <span>Explore Collections</span>
              <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>

            <button
              type="button"
              onClick={onDecorationsClick}
              className="inline-flex items-center gap-2 rounded-full border border-[#D6B45B]/65 bg-[#310D17]/70 px-4 py-2 sm:px-6 sm:py-3 text-xs sm:text-sm font-medium text-[#F5EBDD] backdrop-blur-xs hover:border-[#D6B45B] hover:bg-[#4B101F] transition-colors cursor-pointer"
            >
              <span>Decorations</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

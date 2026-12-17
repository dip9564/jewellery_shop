import React from "react";
import { Gem, ShieldCheck, Store } from "lucide-react";
import { ShopSettings } from "@/types/jewellery";

interface AboutSectionProps {
  settings: ShopSettings;
}

export default function AboutSection({ settings }: AboutSectionProps) {
  return (
    <section
      id="about"
      className="border-t border-[#D6B45B]/15 bg-[#310D17]/35"
    >
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#D6B45B]">
            About Our Showroom
          </p>
          <h2 className="mt-2 font-serif text-2xl font-semibold text-[#F5EBDD] sm:text-4xl">
            {settings.shopName}
          </h2>
          <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#C6B9A9]">
            From a bride&apos;s first necklace to the ring that begins a
            promise – gold, diamond, silver and pearl pieces crafted to be
            treasured for generations.
          </p>
          <p className="mt-2.5 text-sm leading-relaxed text-[#C6B9A9]">
            Trusted for over 30 years in Kalna-I, West Bengal, our physical
            showroom welcomes you to inspect each piece in person, compare
            craftsmanship, and consult directly with our team across our Gold,
            Diamond, Silver, Bridal, Pearl, and Gemstone collections.
          </p>
        </div>

        {/* Subtle inset divider line */}
        <div className="my-7 sm:my-9 border-t border-[#D6B45B]/25" />

        {/* Clean 3-column icon strip without boxes */}
        <div className="grid grid-cols-3 gap-3 sm:gap-8 text-center">
          <div className="flex flex-col items-center">
            <Gem className="h-5 w-5 sm:h-6 sm:w-6 text-[#D6B45B]" />
            <h3 className="mt-2 text-xs sm:text-sm font-semibold text-[#F5EBDD]">
              Curated
            </h3>
            <p className="mt-0.5 text-[11px] sm:text-xs text-[#C6B9A9]">
              Jewellery collections
            </p>
          </div>

          <div className="flex flex-col items-center">
            <Store className="h-5 w-5 sm:h-6 sm:w-6 text-[#D6B45B]" />
            <h3 className="mt-2 text-xs sm:text-sm font-semibold text-[#F5EBDD]">
              Visit Us
            </h3>
            <p className="mt-0.5 text-[11px] sm:text-xs text-[#C6B9A9]">
              Physical showroom
            </p>
          </div>

          <div className="flex flex-col items-center">
            <ShieldCheck className="h-5 w-5 sm:h-6 sm:w-6 text-[#D6B45B]" />
            <h3 className="mt-2 text-xs sm:text-sm font-semibold text-[#F5EBDD]">
              30+ Years
            </h3>
            <p className="mt-0.5 text-[11px] sm:text-xs text-[#C6B9A9]">
              Of customer trust
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

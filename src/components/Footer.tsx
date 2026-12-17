import React from "react";
import Link from "next/link";
import { MapPin, MessageCircle, Navigation, Clock } from "lucide-react";
import { CategoryItem, ShopSettings } from "@/types/jewellery";
import { DEFAULT_SHOP_SETTINGS } from "@/lib/constants";
import { buildGeneralWhatsAppMessage, buildWhatsAppHref } from "@/lib/whatsapp";

interface FooterProps {
  settings: ShopSettings;
  categories: CategoryItem[];
}

export default function Footer({ settings, categories }: FooterProps) {
  const ownerName =
    settings.ownerName?.trim() || DEFAULT_SHOP_SETTINGS.ownerName;
  const mapsUrl =
    settings.googleMapsUrl?.trim() || DEFAULT_SHOP_SETTINGS.googleMapsUrl;
  const openingHoursText =
    settings.openingHours?.trim() || DEFAULT_SHOP_SETTINGS.openingHours;
  const whatsappHref = buildWhatsAppHref(
    settings.whatsappNumber,
    buildGeneralWhatsAppMessage(settings.shopName)
  );
  const currentYear = 2026;

  return (
    <footer className="mt-auto border-t border-[#D6B45B]/25 bg-[#120D0B] text-[#C6B9A9]">
      <div className="mx-auto max-w-7xl px-4 pt-8 pb-20 sm:px-6 sm:py-10 lg:px-8">
        {/* Top Grid: Brand + Links + Showroom */}
        <div className="grid gap-7 lg:grid-cols-12">
          {/* Brand Summary */}
          <div className="lg:col-span-4">
            <h3 className="font-serif text-lg sm:text-xl font-semibold text-[#F5EBDD]">
              {settings.shopName}
            </h3>
            <p className="mt-1 text-xs font-medium text-[#D6B45B]">
              {settings.tagline}
            </p>
            <p className="mt-2 max-w-sm text-xs leading-relaxed text-[#C6B9A9]/85">
              30+ years of trust in Kalna-I. Digital jewellery catalogue for our
              physical showroom — visit us in person for inspection and purchase.
            </p>
          </div>

          {/* Quick Links & Categories (Compact on Mobile) */}
          <div className="lg:col-span-5 grid grid-cols-12 gap-5">
            <div className="col-span-4 sm:col-span-4">
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D6B45B]">
                Explore
              </h4>
              <ul className="mt-2.5 space-y-1.5 text-xs">
                <li>
                  <Link href="/#home" className="hover:text-[#F5EBDD] transition-colors">
                    Home
                  </Link>
                </li>
                <li>
                  <Link href="/#collections" className="hover:text-[#F5EBDD] transition-colors">
                    Collections
                  </Link>
                </li>
                <li>
                  <Link href="/#catalogue" className="hover:text-[#F5EBDD] transition-colors">
                    Catalogue
                  </Link>
                </li>
                <li>
                  <Link href="/wishlist" className="hover:text-[#F5EBDD] transition-colors">
                    Wishlist
                  </Link>
                </li>
                <li>
                  <Link href="/#about" className="hover:text-[#F5EBDD] transition-colors">
                    About
                  </Link>
                </li>
                <li>
                  <Link href="/#contact" className="hover:text-[#F5EBDD] transition-colors">
                    Contact
                  </Link>
                </li>
              </ul>
            </div>

            <div className="col-span-8 sm:col-span-8">
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D6B45B]">
                Categories
              </h4>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {categories
                  .filter((c) => c.active !== false)
                  .map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/?category=${encodeURIComponent(cat.name)}#catalogue`}
                      className="rounded-full border border-[#D6B45B]/20 bg-[#241A17]/70 px-2.5 py-1 text-[11px] text-[#C6B9A9] hover:border-[#D6B45B] hover:text-[#F5EBDD] transition-colors"
                    >
                      {cat.name}
                    </Link>
                  ))}
              </div>
            </div>
          </div>

          {/* Showroom Card */}
          <div className="lg:col-span-3">
            <div className="rounded-xl border border-[#D6B45B]/20 bg-[#241A17]/60 p-4">
              <h4 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D6B45B]">
                Visit Showroom
              </h4>
              {ownerName && (
                <p className="mt-1.5 text-[11px] text-[#C6B9A9]">
                  Proprietor: <span className="text-[#F5EBDD]">{ownerName}</span>
                </p>
              )}
              <p className="mt-1.5 flex items-start gap-2 text-xs text-[#F5EBDD]/90">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D6B45B]" />
                <span>{settings.address}</span>
              </p>
              {openingHoursText && (
                <p className="mt-1.5 flex items-start gap-2 text-[11px] text-[#C6B9A9]">
                  <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D6B45B]" />
                  <span>{openingHoursText}</span>
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#D6B45B]/40 bg-[#4B101F] px-3 py-1.5 text-[11px] font-medium text-[#F5EBDD] hover:border-[#D6B45B] transition-colors"
                >
                  <MessageCircle className="h-3 w-3 text-[#D6B45B]" />
                  <span>{settings.whatsappNumber}</span>
                </a>
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-[#D6B45B]/25 bg-[#17110F] px-3 py-1.5 text-[11px] text-[#D6B45B] hover:border-[#D6B45B] transition-colors"
                >
                  <Navigation className="h-3 w-3" />
                  <span>View Location</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Legal Row */}
        <div className="mt-7 flex flex-col items-center justify-between gap-2 border-t border-[#D6B45B]/15 pt-5 text-[11px] text-[#C6B9A9]/75 sm:flex-row">
          <p>
            &copy; {currentYear} {settings.shopName}. All rights reserved.
          </p>
          <span>Weights shown are approximate</span>
        </div>
      </div>
    </footer>
  );
}

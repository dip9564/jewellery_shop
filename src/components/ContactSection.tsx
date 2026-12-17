"use client";

import React from "react";
import { MapPin, MessageCircle, Navigation, ExternalLink, Phone, Clock } from "lucide-react";
import { ShopSettings } from "@/types/jewellery";
import { DEFAULT_SHOP_SETTINGS } from "@/lib/constants";
import {
  buildGeneralWhatsAppMessage,
  buildTelHref,
  buildWhatsAppHref,
} from "@/lib/whatsapp";

interface ContactSectionProps {
  settings: ShopSettings;
}

export default function ContactSection({ settings }: ContactSectionProps) {
  const mapsUrl =
    settings.googleMapsUrl?.trim() || DEFAULT_SHOP_SETTINGS.googleMapsUrl;
  const ownerName =
    settings.ownerName?.trim() || DEFAULT_SHOP_SETTINGS.ownerName;
  const addressText =
    settings.address?.trim() || DEFAULT_SHOP_SETTINGS.address;
  const openingHoursText =
    settings.openingHours?.trim() || DEFAULT_SHOP_SETTINGS.openingHours;
  const whatsappHref = buildWhatsAppHref(
    settings.whatsappNumber,
    buildGeneralWhatsAppMessage(settings.shopName)
  );
  const telHref = buildTelHref(settings.whatsappNumber);

  return (
    <section
      id="contact"
      className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 border-t border-[#D6B45B]/15"
    >
      <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
        {/* Left Details */}
        <div className="lg:col-span-6">
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-[#D6B45B]">
            Visit Our Showroom
          </p>
          <h2 className="mt-2 font-serif text-2xl font-semibold text-[#F5EBDD] sm:text-3xl">
            Location &amp; Direct Contact
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#C6B9A9]">
            All final jewellery inspections, exact weight verification, and
            purchases take place exclusively at our physical showroom.
          </p>

          <div className="mt-6 space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-[#D6B45B]/20 bg-[#241A17] p-4">
              <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#D6B45B]" />
              <div>
                <h3 className="font-serif text-base font-semibold text-[#F5EBDD]">
                  {settings.shopName}
                </h3>
                {ownerName && (
                  <p className="mt-0.5 text-xs font-medium text-[#D6B45B]">
                    Proprietor: {ownerName}
                  </p>
                )}
                <p className="mt-1 text-sm text-[#C6B9A9]">
                  {addressText}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-[#D6B45B]/20 bg-[#241A17] p-4">
              <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#D6B45B]" />
              <div>
                <h3 className="font-serif text-base font-semibold text-[#F5EBDD]">
                  Call &amp; WhatsApp Enquiry
                </h3>
                <p className="mt-1 text-sm text-[#C6B9A9]">
                  Contact:{" "}
                  <a
                    href={telHref}
                    className="text-[#F5EBDD] hover:text-[#D6B45B] underline decoration-[#D6B45B]/40 underline-offset-4 transition-colors"
                  >
                    {settings.whatsappNumber}
                  </a>
                </p>
              </div>
            </div>

            {openingHoursText && (
              <div className="flex items-start gap-3 rounded-xl border border-[#D6B45B]/20 bg-[#241A17] p-4">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-[#D6B45B]" />
                <div>
                  <h3 className="font-serif text-base font-semibold text-[#F5EBDD]">
                    Showroom Hours
                  </h3>
                  <p className="mt-1 text-sm text-[#C6B9A9]">
                    {openingHoursText}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#D6B45B] px-5 py-2.5 text-sm font-semibold text-[#17110F] hover:bg-[#e2c574] transition-colors"
            >
              <Navigation className="h-4 w-4" />
              <span>View Location</span>
            </a>

            <a
              href={telHref}
              className="inline-flex items-center gap-2 rounded-full border border-[#D6B45B]/50 bg-[#241A17] px-5 py-2.5 text-sm font-medium text-[#F5EBDD] hover:border-[#D6B45B] hover:bg-[#310D17] transition-colors"
            >
              <Phone className="h-4 w-4 text-[#D6B45B]" />
              <span>Call Now</span>
            </a>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-[#D6B45B]/50 bg-[#4B101F] px-5 py-2.5 text-sm font-medium text-[#F5EBDD] hover:bg-[#310D17] hover:border-[#D6B45B] transition-colors"
            >
              <MessageCircle className="h-4 w-4 text-[#D6B45B]" />
              <span>Message on WhatsApp</span>
            </a>
          </div>
        </div>

        {/* Right Showroom Map Card (Desktop only for compact mobile layout) */}
        <div className="hidden lg:block lg:col-span-6">
          <div className="overflow-hidden rounded-2xl border border-[#D6B45B]/25 bg-[#241A17]">
            <div className="relative aspect-[16/10] w-full bg-[#310D17]/50">
              <iframe
                title={`${settings.shopName} Location Map`}
                src={`https://www.google.com/maps?q=${encodeURIComponent(addressText)}&output=embed`}
                className="h-full w-full border-0 opacity-90"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
            <div className="flex items-center justify-between px-4 py-3 border-t border-[#D6B45B]/15 text-xs text-[#C6B9A9]">
              <span>{addressText}</span>
              <a
                href={mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#D6B45B] hover:underline font-medium"
              >
                <span>Open in Maps</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

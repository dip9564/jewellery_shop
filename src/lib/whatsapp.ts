import { JewelleryProduct } from "@/types/jewellery";

/**
 * Formats a material weight line for display.
 * Always labels weights as approximate, never guaranteed.
 */
export function formatApproxWeight(product: JewelleryProduct): string {
  const parts: string[] = [];

  if (product.netMaterialWeight !== null && product.netMaterialWeight > 0) {
    const label =
      product.material === "Silver"
        ? "Approx. Silver Weight"
        : product.material === "Gold" || product.category === "Bridal"
          ? "Approx. Gold Weight"
          : `Approx. ${product.material || "Net"} Weight`;
    parts.push(`${label}: ${product.netMaterialWeight} g`);
  } else if (product.grossWeight !== null && product.grossWeight > 0) {
    parts.push(`Approx. Gross Weight: ${product.grossWeight} g`);
  }

  if (product.stoneWeight !== null && product.stoneWeight > 0) {
    const stoneLabel =
      product.category === "Diamond" || product.material === "Diamond"
        ? "Approx. Diamond Weight"
        : "Approx. Stone Weight";
    parts.push(`${stoneLabel}: ${product.stoneWeight} ct`);
  }

  if (parts.length === 0) {
    return "Weight information available on enquiry.";
  }

  return parts.join(" • ");
}

/**
 * Normalizes a configured WhatsApp number.
 * If the number still contains masked characters like 'X' or is incomplete,
 * returns null so we don't invent digits and instead open WhatsApp share/compose.
 */
export function getCleanWhatsAppDigits(rawNumber: string): string | null {
  if (!rawNumber || /[xX]/.test(rawNumber)) {
    return null;
  }
  const digits = rawNumber.replace(/\D/g, "");
  if (digits.length < 10) {
    return null;
  }
  // Prepend India country code 91 if 10-digit mobile number
  if (digits.length === 10) {
    return `91${digits}`;
  }
  return digits;
}

export function buildProductWhatsAppMessage(
  product: JewelleryProduct,
  shopName: string,
  productUrl: string
): string {
  const weightLine = formatApproxWeight(product);
  const rawImage = product.imageUrls?.[0] || "";
  const baseSite =
    process.env.NEXT_PUBLIC_SITE_URL || "https://lakshminarayanjewellers.in";
  const imageUrl = rawImage.startsWith("http")
    ? rawImage
    : rawImage.startsWith("/")
      ? `${baseSite}${rawImage}`
      : "";

  const lines = [
    `Hello ${shopName}!`,
    "",
    "I found this jewellery on your website and would like to know more.",
    "",
    `Product: ${product.name}`,
    `Product Code: ${product.productCode}`,
    `Category: ${product.category}`,
    `Approx. Weight: ${weightLine}`,
    "",
    "Please confirm its availability and provide further details.",
    "",
    `Website: ${productUrl}`,
  ];

  if (imageUrl) {
    lines.push(`Photo: ${imageUrl}`);
  }

  lines.push("", "Thank you.");
  return lines.join("\n");
}

export function buildGeneralWhatsAppMessage(shopName: string): string {
  return [
    `Hello ${shopName}!`,
    "",
    "I am visiting your digital jewellery showroom and would like to enquire about your collections and showroom visit.",
    "",
    "Thank you.",
  ].join("\n");
}

export function buildWhatsAppHref(rawNumber: string, message: string): string {
  const encoded = encodeURIComponent(message);
  const cleanDigits = getCleanWhatsAppDigits(rawNumber);
  if (cleanDigits) {
    return `https://wa.me/${cleanDigits}?text=${encoded}`;
  }
  return `https://api.whatsapp.com/send?text=${encoded}`;
}

export function buildTelHref(rawNumber: string): string {
  const cleanDigits = getCleanWhatsAppDigits(rawNumber);
  if (cleanDigits) {
    return `tel:+${cleanDigits}`;
  }
  const fallbackDigits = (rawNumber || "").replace(/\D/g, "");
  return fallbackDigits ? `tel:${fallbackDigits}` : "tel:";
}

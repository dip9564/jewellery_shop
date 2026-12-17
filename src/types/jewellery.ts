export type StockStatus = "available" | "reserved" | "sold" | "unavailable";

export type DefaultCategoryName =
  | "Gold"
  | "Diamond"
  | "Silver"
  | "Bridal"
  | "Pearl"
  | "Gemstone";

export interface JewelleryProduct {
  id: string;
  productCode: string;
  name: string;
  category: string;
  jewelleryType: string;
  purity: string;
  material: string;
  grossWeight: number | null;
  netMaterialWeight: number | null;
  stoneWeight: number | null;
  description: string;
  imageUrls: string[];
  thumbnailUrls?: string[];
  status: StockStatus;
  featured: boolean;
  isSample?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  order: number;
  active: boolean;
}

export interface ShopSettings {
  shopName: string;
  ownerName?: string;
  tagline: string;
  heroDescription: string;
  whatsappNumber: string;
  address: string;
  openingHours?: string;
  googleMapsUrl: string;
  logoUrl: string;
  heroImageUrl: string;
  instagramUrl: string;
  facebookUrl: string;
  showSoldInCatalogue: boolean;
}

export interface EnquiryLog {
  id: string;
  productId: string;
  productCode: string;
  productName: string;
  category: string;
  createdAt: number;
  source: "card" | "detail" | "general";
}

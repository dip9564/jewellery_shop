import { Suspense } from "react";
import type { Metadata } from "next";
import ProductDetailClient from "@/components/ProductDetailClient";
import { SAMPLE_PRODUCTS } from "@/lib/constants";

interface FirestoreField {
  stringValue?: string;
  arrayValue?: { values?: { stringValue?: string }[] };
}

async function fetchProductMeta(id: string): Promise<{
  name: string;
  productCode: string;
  category: string;
  description: string;
  imageUrl: string;
} | null> {
  if (id.startsWith("sample-")) {
    const sample = SAMPLE_PRODUCTS.find((p) => p.id === id);
    if (!sample) return null;
    return {
      name: sample.name,
      productCode: sample.productCode,
      category: sample.category,
      description: sample.description,
      imageUrl: sample.imageUrls?.[0] || "/images/hero-bridal-v2.jpg",
    };
  }

  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) return null;

  try {
    const res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/products/${encodeURIComponent(id)}`,
      { next: { revalidate: 300 } }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { fields?: Record<string, FirestoreField> };
    const f = json.fields;
    if (!f) return null;

    const firstImg = f.imageUrls?.arrayValue?.values?.[0]?.stringValue;
    return {
      name: f.name?.stringValue || "Jewellery Piece",
      productCode: f.productCode?.stringValue || "",
      category: f.category?.stringValue || "Jewellery",
      description:
        f.description?.stringValue ||
        "Explore approximate weight, purity and availability at Lakshmi Narayan Jewellers.",
      imageUrl: firstImg || "/images/hero-bridal-v2.jpg",
    };
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: PageProps<"/product/[id]">): Promise<Metadata> {
  const { id } = await params;
  const meta = await fetchProductMeta(id);

  if (!meta) {
    return {
      title: "Jewellery Details",
      description:
        "View approximate material weight, purity, availability and enquire on WhatsApp with Lakshmi Narayan Jewellers.",
    };
  }

  const title = meta.productCode
    ? `${meta.name} (${meta.productCode})`
    : meta.name;

  return {
    title,
    description: meta.description,
    openGraph: {
      title: `${title} | Lakshmi Narayan Jewellers`,
      description: meta.description,
      images: [
        {
          url: meta.imageUrl,
          width: 1200,
          height: 900,
          alt: meta.name,
        },
      ],
    },
  };
}

async function ProductDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ProductDetailClient productId={id} />;
}

export default function ProductDetailPage({
  params,
}: PageProps<"/product/[id]">) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#17110F] flex items-center justify-center text-sm text-[#C6B9A9]">
          Loading jewellery details...
        </div>
      }
    >
      <ProductDetailLoader params={params} />
    </Suspense>
  );
}

import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "https://lakshminarayanjewellers.in";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/product/", "/wishlist"],
        disallow: ["/admin", "/admin/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}

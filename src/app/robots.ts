import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  const base = process.env.SITE_URL || "http://localhost:3000";
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/en/cart", "/bn/cart", "/en/checkout", "/bn/checkout"] }], sitemap: `${base}/sitemap.xml` };
}

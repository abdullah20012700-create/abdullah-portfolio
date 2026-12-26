import type { MetadataRoute } from "next";

/**
 * Security Note:
 * We intentionally disallow common admin/API paths WITHOUT embedding the secret
 * `ADMIN_ROUTE_SLUG` in robots.txt (since listing the secret URL publicly would
 * leak it). The secret CMS route itself sends `X-Robots-Tag: noindex, nofollow, noarchive`
 * and `<meta name="robots" content="noindex,nofollow">`.
 */
export default function robots(): MetadataRoute.Robots {
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
    "https://abdullah-portfolio-clean.vercel.app";

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/admin/", "/api/auth/", "/admin", "/dashboard", "/cms-gate"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}

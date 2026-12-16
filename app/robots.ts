import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin",
        "/admin/",
        "/account",
        "/account/",
        "/dashboard",
        "/auth",
        "/activate",
        "/forgot-password",
        "/reset-password"
      ]
    },
    sitemap: "https://www.auspunjabmotorworks.com.au/sitemap.xml",
    host: "https://www.auspunjabmotorworks.com.au"
  };
}

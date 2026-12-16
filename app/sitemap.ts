import type { MetadataRoute } from "next";

const routes = ["", "/about", "/services", "/contact", "/book"];

export default function sitemap(): MetadataRoute.Sitemap {
  return routes.map((route) => ({
    url: `https://www.auspunjabmotorworks.com.au${route}`,
    lastModified: new Date()
  }));
}

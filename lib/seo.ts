import type { Metadata } from "next";

export const SITE_URL = "https://www.auspunjabmotorworks.com.au";
export const SITE_NAME = "AUSPUNJAB MOTOR WORKS";
export const SITE_LOGO = `${SITE_URL}/images/logo.jpeg`;

const OG_IMAGE = {
  url: "/images/logo.jpeg",
  width: 1254,
  height: 1254,
  alt: `${SITE_NAME} logo`
};

/**
 * Next.js merges metadata shallowly: a page that sets `openGraph` / `twitter`
 * replaces the layout's object entirely. This helper builds the full objects so
 * each page gets its own og:title / og:url while keeping site name and image.
 */
export function pageSocialMetadata(
  title: string,
  description: string,
  path: string
): Pick<Metadata, "openGraph" | "twitter"> {
  return {
    openGraph: {
      siteName: SITE_NAME,
      title,
      description,
      url: `${SITE_URL}${path === "/" ? "" : path}`,
      type: "website",
      locale: "en_AU",
      images: [OG_IMAGE]
    },
    twitter: {
      card: "summary",
      title,
      description,
      images: [OG_IMAGE.url]
    }
  };
}

const AU_ADDRESS = /^(.+?),\s*(.+?),?\s+(VIC|NSW|QLD|SA|WA|TAS|NT|ACT)\s+(\d{4})$/i;

/** Splits "4 Prosperity Loop, Officer South, VIC 3809" into schema.org PostalAddress fields. */
export function toPostalAddress(address: string) {
  const match = address.trim().match(AU_ADDRESS);
  if (!match) {
    return { "@type": "PostalAddress", streetAddress: address, addressCountry: "AU" };
  }
  const [, street, locality, region, postcode] = match;
  return {
    "@type": "PostalAddress",
    streetAddress: street.trim(),
    addressLocality: locality.trim(),
    addressRegion: region.toUpperCase(),
    postalCode: postcode,
    addressCountry: "AU"
  };
}

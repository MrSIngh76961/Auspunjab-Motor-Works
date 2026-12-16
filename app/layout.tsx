import type { Metadata } from "next";
import "./globals.css";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { getWorkshopProfile, getSiteContact, getWorkingHoursSummary, getTodayWorkshopStatus } from "@/lib/settings/dal";
import { WorkshopBrandingProvider } from "@/components/providers/workshop-branding-context";
import { SITE_LOGO, SITE_NAME, SITE_URL, pageSocialMetadata, toPostalAddress } from "@/lib/seo";

const HOME_TITLE = "AUSPUNJAB MOTOR WORKS | Premium Automotive Service Booking";
const HOME_DESCRIPTION =
  "Book premium automotive servicing at AUSPUNJAB MOTOR WORKS. Expert diagnostics, maintenance, repair, and workshop care.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: HOME_TITLE,
    template: `%s | ${SITE_NAME}`
  },
  description: HOME_DESCRIPTION,
  keywords: [SITE_NAME, "automotive service booking", "car workshop", "vehicle service"],
  alternates: {
    canonical: "/"
  },
  ...pageSocialMetadata(HOME_TITLE, HOME_DESCRIPTION, "/"),
  robots: {
    index: true,
    follow: true
  }
};

export default async function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [profile, contact, hours, todayStatus] = await Promise.all([
    getWorkshopProfile(),
    getSiteContact(),
    getWorkingHoursSummary(),
    getTodayWorkshopStatus()
  ]);
  const branding = {
    name: profile.name,
    logoUrl: profile.logoUrl,
    hours,
    ...contact,
    ...todayStatus,
    bankAccountName: profile.bank_account_name,
    bankBsb: profile.bank_bsb,
    bankAccountNumber: profile.bank_account_number
  };

  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "AutoRepair",
    "@id": `${SITE_URL}/#business`,
    name: SITE_NAME,
    legalName: SITE_NAME,
    url: SITE_URL,
    logo: profile.logoUrl ?? SITE_LOGO,
    image: profile.logoUrl ?? SITE_LOGO,
    telephone: contact.phone,
    email: contact.email,
    address: toPostalAddress(contact.address)
  };

  // Google derives the site name shown in search results from WebSite structured data.
  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: SITE_NAME,
    alternateName: ["AusPunjab Motor Works", "Aus Punjab Motor Works"],
    url: `${SITE_URL}/`,
    publisher: { "@id": `${SITE_URL}/#business` }
  };

  return (
    <html lang="en">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
        />
        <WorkshopBrandingProvider branding={branding}>
          <Navbar />
          {children}
          <Footer />
        </WorkshopBrandingProvider>
      </body>
    </html>
  );
}

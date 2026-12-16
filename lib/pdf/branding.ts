import "server-only";
import path from "node:path";
import fs from "node:fs";
import { getWorkshopProfile, getSiteContact } from "@/lib/settings/dal";

export type InvoicePdfBranding = {
  name: string;
  phone: string;
  landline: string | null;
  email: string;
  address: string;
  website: string | null;
  logoBuffer: Buffer;
  bankAccountName: string | null;
  bankBsb: string | null;
  bankAccountNumber: string | null;
};

function readBundledLogo(): Buffer {
  return fs.readFileSync(path.join(process.cwd(), "public", "images", "logo-pdf.png"));
}

/** react-pdf needs an actual Buffer (not a URL string) to render an <Image> reliably, so a custom logo is downloaded up front and falls back to the bundled logo on any failure. */
export async function getInvoicePdfBranding(): Promise<InvoicePdfBranding> {
  const [profile, contact] = await Promise.all([getWorkshopProfile(), getSiteContact()]);

  let logoBuffer: Buffer;
  if (profile.logoUrl) {
    try {
      const response = await fetch(profile.logoUrl);
      if (!response.ok) throw new Error(`Logo fetch failed with status ${response.status}`);
      logoBuffer = Buffer.from(await response.arrayBuffer());
    } catch {
      logoBuffer = readBundledLogo();
    }
  } else {
    logoBuffer = readBundledLogo();
  }

  return {
    name: profile.name,
    phone: contact.phone,
    landline: contact.landline,
    email: contact.email,
    address: contact.address,
    website: contact.website,
    logoBuffer,
    bankAccountName: profile.bank_account_name,
    bankBsb: profile.bank_bsb,
    bankAccountNumber: profile.bank_account_number
  };
}

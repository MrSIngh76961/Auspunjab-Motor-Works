import "server-only";
import { getWorkshopProfile, getSiteContact } from "@/lib/settings/dal";

export function escapeHtml(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

export function detailRows(rows: { label: string; value: string }[]) {
  const cells = rows
    .map(
      (row) =>
        `<tr><td style="padding:12px 18px;background:#f7faf6;border-bottom:1px solid #e6ede6;font-size:12px;font-weight:700;color:#7d8c82;text-transform:uppercase;letter-spacing:.06em;width:38%;">${escapeHtml(row.label)}</td><td style="padding:12px 18px;border-bottom:1px solid #e6ede6;font-size:14px;color:#17342b;font-weight:600;">${escapeHtml(row.value)}</td></tr>`
    )
    .join("");

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:22px 0;border:1px solid #e0e9e1;border-radius:12px;overflow:hidden;border-collapse:collapse;">${cells}</table>`;
}

export async function renderEmailLayout({
  preheader,
  heading,
  bodyHtml,
  ctaLabel,
  ctaUrl
}: {
  preheader: string;
  heading: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaUrl?: string;
}) {
  const [profile, contact] = await Promise.all([getWorkshopProfile(), getSiteContact()]);

  const cta =
    ctaLabel && ctaUrl
      ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 8px;"><tr><td style="border-radius:12px;background:#ff7000;"><a href="${escapeHtml(ctaUrl)}" style="display:inline-block;padding:14px 28px;font-size:14px;font-weight:800;color:#17342b;text-decoration:none;letter-spacing:.02em;">${escapeHtml(ctaLabel)}</a></td></tr></table>`
      : "";

  const logo = profile.logoUrl
    ? `<img src="${escapeHtml(profile.logoUrl)}" alt="${escapeHtml(profile.name)}" width="36" height="36" style="display:block;border-radius:8px;object-fit:cover;" />`
    : "";

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(heading)}</title>
</head>
<body style="margin:0;padding:0;background:#edf0e9;font-family:Arial,Helvetica,sans-serif;">
<span style="display:none;font-size:1px;color:#edf0e9;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;">${escapeHtml(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#edf0e9;padding:32px 16px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fffdf7;border-radius:20px;overflow:hidden;box-shadow:0 18px 55px rgba(38,70,53,0.08);">
<tr><td style="background:linear-gradient(120deg,#113c31,#0a2724);padding:28px 32px;">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
${logo ? `<td style="padding-right:12px;">${logo}</td>` : ""}
<td>
<p style="margin:0;font-size:11px;font-weight:800;letter-spacing:.2em;text-transform:uppercase;color:#ff7000;">${escapeHtml(profile.name)}</p>
</td>
</tr></table>
</td></tr>
<tr><td style="padding:36px 32px 8px;">
<h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;color:#17342b;">${escapeHtml(heading)}</h1>
<div style="font-size:15px;line-height:1.7;color:#3f5148;">${bodyHtml}</div>
${cta}
</td></tr>
<tr><td style="padding:28px 32px 32px;">
<p style="margin:0;font-size:12px;line-height:1.7;color:#8a968f;border-top:1px solid #e6ede6;padding-top:20px;">
${escapeHtml(profile.name)} &middot; ${escapeHtml(contact.address)}<br />
${escapeHtml(contact.phone)}${contact.landline ? ` &middot; ${escapeHtml(contact.landline)}` : ""} &middot; ${escapeHtml(contact.email)}<br />
This is an automated message, please do not reply directly to this email.
</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

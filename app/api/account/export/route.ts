import { NextResponse } from "next/server";
import { getCurrentUser, getMySettings, verifySession } from "@/lib/auth/dal";

export async function GET() {
  await verifySession();
  const [profile, settings] = await Promise.all([getCurrentUser(), getMySettings()]);

  const payload = {
    exportedAt: new Date().toISOString(),
    profile: profile
      ? {
          name: profile.name,
          email: profile.email,
          phone: profile.phone,
          address: profile.address,
          preferredContact: profile.preferred_contact,
          customerSince: profile.created_at
        }
      : null,
    notificationPreferences: settings
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": 'attachment; filename="my-account-data.json"'
    }
  });
}

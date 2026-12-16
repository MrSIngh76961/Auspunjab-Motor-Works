import type { Metadata } from "next";
import { AuthPanel } from "@/components/sections/auth-panel";

export const metadata: Metadata = {
  title: "Sign In or Sign Up | AUS PUNJAB MOTOR",
  description: "Sign in or create an AUS PUNJAB MOTOR account to manage service bookings and vehicle details."
};

export default async function AuthPage({ searchParams }: { searchParams: Promise<{ disabled?: string }> }) {
  const { disabled } = await searchParams;
  return (
    <main className="pt-32 md:pt-40">
      <AuthPanel disabledNotice={disabled === "1"} />
    </main>
  );
}

import type { NextConfig } from "next";
import { version } from "./package.json";

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_APP_VERSION: version,
    NEXT_PUBLIC_BUILD_TIME: new Date().toISOString()
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com"
      },
      {
        protocol: "https",
        hostname: "llymvxvpunaigjpaxdkh.supabase.co"
      },
      {
        protocol: "https",
        hostname: "madeimehlarsplpowixn.supabase.co"
      }
    ]
  }
};

export default nextConfig;

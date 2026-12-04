import path from "node:path";
import type { NextConfig } from "next";

// PREP_LOOK=1 uses .next-look so 8081 can stay open while Patrick uses 8080.
const look = process.env.PREP_LOOK === "1";

const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
];

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  ...(look ? { distDir: ".next-look" } : {}),
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: SECURITY_HEADERS,
      },
    ];
  },
};

export default nextConfig;

import path from "node:path";
import type { NextConfig } from "next";

// PREP_LOOK=1 uses .next-look so 8081 can stay open while Patrick uses 8080.
const look = process.env.PREP_LOOK === "1";

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  ...(look ? { distDir: ".next-look" } : {}),
};

export default nextConfig;

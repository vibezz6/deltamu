import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Home dir has its own package-lock.json; pin tracing to this app.
  outputFileTracingRoot: path.join(__dirname),
};

export default nextConfig;

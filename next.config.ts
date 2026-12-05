import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // three.js ships modern ESM; transpiling keeps older mobile Safari happy.
  transpilePackages: ["three"],
  // The link-preview image reads scene pictures and stored greetings from disk.
  outputFileTracingIncludes: {
    "/api/og": ["./public/previews/**", "./public/greetings/**"],
    "/*": ["./public/greetings/**"],
    "/cards/*": ["./public/greetings/**"],
  },
};

export default nextConfig;

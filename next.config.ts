import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  allowedDevOrigins: ["192.168.124.88"],

  // Proxy /api/v1/* to the deployed backend to avoid CORS issues.
  // The browser never touches e-fact-api.onrender.com directly.
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: "https://e-fact-api.onrender.com/api/v1/:path*",
      },
    ];
  },
  experimental: {
    agentUpgrade: "security",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

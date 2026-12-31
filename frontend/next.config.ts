import type { NextConfig } from "next";

const publicHost = new URL(process.env.NEXT_PUBLIC_PUBLIC_URL ?? "http://localhost:3000").hostname;

const nextConfig: NextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: [publicHost],
  async rewrites() {
    return [
      { source: "/api/:path*", destination: "http://127.0.0.1:8000/api/:path*" },
    ];
  },
};

export default nextConfig;


import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  turbopack: { root: "./" },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.gankinterview.cn",
      },
      {
        protocol: "https",
        hostname: "cms.gankinterview.com",
      },
    ],
  },
};

export default nextConfig;

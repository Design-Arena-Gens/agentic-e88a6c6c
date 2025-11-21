import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "api.memegen.link",
      },
    ],
  },
};

export default nextConfig;

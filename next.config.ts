import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  distDir: process.env.EDGEFLOW_BUILD_DIR || ".next",
};

export default nextConfig;

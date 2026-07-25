import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typescript: {
    // Skip type checking on build (workaround for SWC WASM win32 crash)
    ignoreBuildErrors: true,
  },
};

export default nextConfig;

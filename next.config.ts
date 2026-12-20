import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  devIndicators: false,
  basePath: process.env.GITHUB_PAGES === "true" ? "/theglobalpixel" : "",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;

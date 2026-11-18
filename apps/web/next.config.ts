import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Transpile the shared TypeScript source in @frame/core (published as source,
  // not pre-built) so Turbopack/webpack compile it with the app.
  transpilePackages: ["@frame/core"],
};

export default nextConfig;

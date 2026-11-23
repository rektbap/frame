import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Point the plugin at our cookie-based request config (no locale route prefixes).
const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  // Transpile the shared TypeScript source in @frame/core (published as source,
  // not pre-built) so Turbopack/webpack compile it with the app.
  transpilePackages: ["@frame/core"],
};

export default withNextIntl(nextConfig);

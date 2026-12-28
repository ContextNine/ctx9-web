import { join } from "node:path";
import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  output: "standalone",
  outputFileTracingRoot: join(import.meta.dirname, "../.."),
  // The admin and migration commands load these from the same traced modules.
  serverExternalPackages: ["pg", "@node-rs/argon2"],
  experimental: { optimizePackageImports: ["@ctx9/ui"] },
  eslint: { ignoreDuringBuilds: true },
};

export default config;

import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Workspace packages ship untranspiled TS source (no build step) — Next
  // needs to run them through its own compiler rather than treating them
  // as pre-built node_modules.
  transpilePackages: ['@diagnostics/sdk', '@diagnostics/types'],
};

export default nextConfig;

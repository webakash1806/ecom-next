import path from 'node:path';

import type { NextConfig } from 'next';

// The copied pages import from 'react-router-dom'. Point that at a small shim over
// next/navigation so the page code stays exactly as it is in the Vite client.
const routerShim = path.resolve(__dirname, 'src/lib/router-compat.tsx');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  outputFileTracingRoot: __dirname,
  images: { unoptimized: true },
  turbopack: {
    resolveAlias: { 'react-router-dom': './src/lib/router-compat.tsx' },
  },
  webpack: (config) => {
    config.resolve.alias['react-router-dom'] = routerShim;
    return config;
  },
};

export default nextConfig;

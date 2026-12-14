/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },
  async rewrites() {
    const backend = process.env.BACKEND_INTERNAL_URL || 'http://127.0.0.1:3001';
    // Proxy backend-served static asset paths in local/on-prem (mirrors the Flomiz pattern).
    return [{ source: '/api/files/:path*', destination: `${backend}/api/files/:path*` }];
  },
};
module.exports = nextConfig;

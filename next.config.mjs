/** @type {import('next').NextConfig} */
const isGithubPages = process.env.GITHUB_PAGES === 'true';
const basePath = process.env.BASE_PATH || '';

const nextConfig = {
  reactStrictMode: true,
  images: { unoptimized: true },
  ...(isGithubPages
    ? {
        output: 'export',
        basePath,
        assetPrefix: basePath || undefined,
      }
    : {}),
};

export default nextConfig;

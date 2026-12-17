/** @type {import('next').NextConfig} */
const isGithubPages = process.env.GITHUB_PAGES === 'true';
const basePath = process.env.BASE_PATH || '';

const nextConfig = {
  reactStrictMode: true,
  // The Pages workflow omits app/api. Prepare briefs entirely in the browser.
  env: { NEXT_PUBLIC_BRIEF_MODE: isGithubPages ? 'draft' : 'api' },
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

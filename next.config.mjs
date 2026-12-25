const deploymentId =
  process.env.NEXT_DEPLOYMENT_ID ||
  process.env.WORKERS_CI_COMMIT_SHA ||
  process.env.GITHUB_SHA ||
  '';

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  trailingSlash: false,
  images: { unoptimized: true },
  eslint: { ignoreDuringBuilds: true },
  ...(deploymentId ? { deploymentId } : {}),
};

export default nextConfig;

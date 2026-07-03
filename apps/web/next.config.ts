import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // shared package ships raw TypeScript; Next compiles it as part of the app
  transpilePackages: ['@ai-receptionist/shared'],
};

export default nextConfig;

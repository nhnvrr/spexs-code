import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  transpilePackages: ['@repo/trpc', '@repo/db'],
}

export default nextConfig

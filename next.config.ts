/**
 * Next.js 配置 —— 静态导出模式（Cloudflare Pages 部署）
 * 构建产物输出到 ./out，可直接作为静态站点托管
 */
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 静态导出：适合内容站，每次 git push 触发全量重新构建
  output: 'export',

  // 静态导出不支持内置图片优化服务，图片原样输出
  // 文章配图本身来自 R2/图床 CDN，已自带分发能力
  images: {
    unoptimized: true,
    // 如需启用优化（部署到 Vercel/Node 服务器时），删除上一行并配置域名白名单：
    // remotePatterns: [
    //   { protocol: 'https', hostname: 'pub-xxxxxxxx.r2.dev' },  // Cloudflare R2
    //   { protocol: 'https', hostname: 'images.unsplash.com' },
    // ],
  },

  // 实验性功能
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },

  // 压缩和优化
  compress: true,
  productionBrowserSourceMaps: false,
  trailingSlash: false,

  // 构建时忽略检查（开发时方便，生产环境建议修复）
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
};

export default nextConfig;

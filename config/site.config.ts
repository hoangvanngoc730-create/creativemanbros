/**
 * 网站配置（由 new-site.mjs 生成，可随时手动调整）
 */

import { SiteConfig } from '@/types/article';

export const siteConfig: SiteConfig = {
  name: 'Creative Man Bros',

  description: 'Design tool reviews, branding guides and creative inspiration from Creative Man Bros.',

  url: process.env.NEXT_PUBLIC_SITE_URL || 'https://creativemanbros.com',

  contactEmail: 'info@creativemanbros.com',

  categories: [
    {
      id: 'category-1',
      name: 'Design Tool Reviews',
      slug: 'design-tool-reviews',
      description: 'Hands-on reviews of the design tools you use daily',
    },
    {
      id: 'category-2',
      name: 'Tool Comparisons',
      slug: 'design-tool-comparisons',
      description: 'Design tools compared feature by feature',
    },
    {
      id: 'category-3',
      name: 'Branding Guides',
      slug: 'branding-guides',
      description: 'Building a brand identity without the agency bill',
    },
    {
      id: 'category-4',
      name: 'Typography Guides',
      slug: 'typography-guides',
      description: 'Choosing and pairing fonts like a pro',
    },
    {
      id: 'category-5',
      name: 'Portfolio Guides',
      slug: 'portfolio-guides',
      description: 'Portfolio platforms and presentation compared',
    },
  ],
};

/** 分类 slug → 展示名（文章卡片/标签等处避免直接显示 slug） */
export function categoryName(slug: string): string {
  const matched = siteConfig.categories.find(
    (c) => c.slug.toLowerCase() === String(slug).toLowerCase()
  );
  return matched ? matched.name : String(slug);
}

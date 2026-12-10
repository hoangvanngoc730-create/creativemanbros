/**
 * 网站配置（由 new-site.mjs 生成，可随时手动调整）
 */

import { SiteConfig } from '@/types/article';

export const siteConfig: SiteConfig = {
  name: 'Creative Man Bros',

  description: 'Design tool reviews, branding guides and creative inspiration from Creative Man Bros.',

  url: process.env.NEXT_PUBLIC_SITE_URL || 'https://creativemanbros.com',

  contactEmail: 'contact@example.com',

  categories: [
    {
      id: 'category-1',
      name: 'Design Tool Reviews',
      slug: 'design-tool-reviews',
      description: 'Design Tool Reviews articles and buying advice',
    },
    {
      id: 'category-2',
      name: 'Branding Guides',
      slug: 'branding-guides',
      description: 'Branding Guides articles and buying advice',
    },
    {
      id: 'category-3',
      name: 'Creative Inspiration',
      slug: 'inspiration',
      description: 'Creative Inspiration articles and buying advice',
    },
    {
      id: 'category-4',
      name: 'Typography Guides',
      slug: 'typography-guides',
      description: 'Typography Guides articles and buying advice',
    },
    {
      id: 'category-5',
      name: 'Portfolio Guides',
      slug: 'portfolio-guides',
      description: 'Portfolio Guides articles and buying advice',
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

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
  ],
};

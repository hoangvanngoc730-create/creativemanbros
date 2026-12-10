/**
 * 首页配置文件
 * 控制首页各模块的显示行为与文案
 * 新建站点时按需调整 copy 和 categoryMapping 即可
 */

export const homepageConfig = {
  // 模块显示开关
  modules: {
    hero: true,              // 图片滚动英雄区
    featured: true,          // 精选文章（HeroGrid）
    destinations: true,      // 推荐文章（Product Spotlight 分区）
    timeline: true,          // 时间线（自动检测）
    guides: true,            // 指南分区
    latest: true,            // 最新文章
    newsletter: true,        // 邮件订阅
  },

  // 文章数量配置
  limits: {
    hero: 3,                 // 英雄区文章数
    featured: 3,             // 精选文章数
    destinations: 6,         // 推荐分区文章数
    guides: 4,               // 指南分区文章数
    itineraries: 6,          // 行程推荐数
    latest: 9,               // 最新文章数
    timelineItems: 7,        // 时间线项目数
  },

  // 分类映射规则：控制首页"推荐/指南"两个分区收录哪些分类
  // 按子串匹配文章 frontmatter 的 category slug（如 'reviews'）
  categoryMapping: {
    // 推荐分区（Featured / Product Spotlight）
    destinations: ['review', 'comparison', 'top-picks'],

    // 指南分区
    guides: ['guide', 'how-to', 'buying', 'tutorial'],
  },

  // 自动检测规则
  autoDetection: {
    // 行程/清单类文章关键词（用于时间线模块，可留空禁用）
    itineraryKeywords: ['itinerary', 'road trip', 'day trip', 'plan', 'checklist'],

    // 价格类文章关键词
    priceKeywords: ['price', 'deal', 'comparison', 'tracker'],

    // 攻略类文章关键词
    guideKeywords: ['guide', 'how to', 'tips', 'tutorial'],
  },

  // 首页文案（TODO: 新建站点时替换成你的行业文案）
  copy: {
    heroSubtitle: 'Trusted Reviews & Buying Guides',
    heroFallbackDescription: 'Expert reviews and buying guides to help you choose the right products.',
    heroCtaText: 'Read Full Review',

    featuredEyebrow: "What's Hot",
    featuredTitle: 'Featured This Week',

    destinationsEyebrow: 'In-Depth Reviews',
    destinationsTitle: 'Featured Articles',
    destinationsSubtitle: 'Comprehensive reviews and comparisons of the latest products',

    guidesEyebrow: 'Learn',
    guidesTitle: 'Buying Guides',

    latestEyebrow: 'Fresh',
    latestTitle: 'Latest Articles',

    emptyStateTitle: 'Coming Soon',
    emptyStateDescription: "We're preparing comprehensive reviews and buying guides. Stay tuned for expert insights and recommendations.",

    newsletterTitle: 'Stay Ahead of the Curve',
    newsletterDescription: 'Weekly reviews, buying guides, and exclusive deals delivered to your inbox',
  },
};

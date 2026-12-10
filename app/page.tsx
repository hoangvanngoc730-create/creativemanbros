/**
 * 首页 —— 文案与分区行为由 config/homepage.config.ts 控制
 * 视觉：浅色编辑风，深色锚点（页头/Hero/页脚）
 */

import { siteConfig } from '@/config/site.config';
import { homepageConfig } from '@/config/homepage.config';
import { getAllArticles } from '@/lib/content';
import { getHomepageArticles } from '@/lib/homepage';
import { ArticleCard } from '@/components/ArticleCard';
import { HeroGrid } from '@/components/HeroGrid';
import { HeroCarousel } from '@/components/HeroCarousel';
import { NewsletterSubscribe } from '@/components/NewsletterSubscribe';
import Link from 'next/link';

export async function generateMetadata() {
  return {
    title: siteConfig.name,
    description: siteConfig.description,
  };
}

/** 分区标题：左对齐 + 眉题短线 + 可选右侧链接 */
function SectionHeading({
  eyebrow,
  title,
  subtitle,
  linkHref,
  linkText,
  center = false,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  linkHref?: string;
  linkText?: string;
  center?: boolean;
}) {
  return (
    <div className={`mb-10 ${center ? 'text-center' : 'flex flex-wrap items-end justify-between gap-4'}`}>
      <div className={center ? '' : 'max-w-2xl'}>
        <p className={`flex items-center gap-3 text-[11px] font-bold tracking-[0.25em] uppercase text-brand-primary mb-3 ${center ? 'justify-center' : ''}`}>
          <span className="inline-block h-[3px] w-8 bg-brand-accent" aria-hidden="true" />
          {eyebrow}
          {center && <span className="inline-block h-[3px] w-8 bg-brand-accent" aria-hidden="true" />}
        </p>
        <h2 className="text-h2 md:text-headline text-brand-dark tracking-tight text-balance">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-3 text-subtitle text-slate-600 leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {linkHref && linkText && !center && (
        <Link
          href={linkHref}
          className="group inline-flex items-center gap-1.5 text-sm font-bold text-brand-primary hover:text-brand-accent transition-colors uppercase tracking-wider"
        >
          {linkText}
          <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
          </svg>
        </Link>
      )}
    </div>
  );
}

export default async function HomePage() {
  const articles = await getAllArticles();
  const copy = homepageConfig.copy;

  // Banner 轮播：置顶文章（按日期升序），无置顶时回退到最新一篇
  const pinned = articles.filter((a) => a.pinned === true);
  const bannerArticles = (pinned.length > 0
    ? [...pinned].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    : articles.slice(0, 1)
  ).slice(0, homepageConfig.limits.hero);

  const heroBannerSlugs = bannerArticles.map((a) => a.slug);
  const homepageArticles = getHomepageArticles(articles, heroBannerSlugs);

  const hasProducts = homepageArticles.destinations.length > 0;
  const hasGuides = homepageArticles.guides.length > 0;

  const primaryCategory = siteConfig.categories[0];
  const guidesCategory = siteConfig.categories.find((c) => homepageConfig.categoryMapping.guides.some((m: string) => c.slug.includes(m))) || primaryCategory;

  return (
    <div className="min-h-screen bg-brand-bg">
      {/* 1. Hero 轮播（深色锚点） */}
      <HeroCarousel
        slides={bannerArticles.map((article) => ({
          title: article.title,
          subtitle: copy.heroSubtitle,
          description: article.excerpt || copy.heroFallbackDescription,
          image: article.featuredImage,
          ctaText: copy.heroCtaText,
          ctaLink: `/article/${article.slug}`,
        }))}
      />

      {/* 2. 精选网格 */}
      {homepageArticles.hero.length > 0 && (
        <section className="py-14 md:py-20 bg-brand-bg">
          <div className="container mx-auto px-4">
            <SectionHeading
              eyebrow={copy.featuredEyebrow}
              title={copy.featuredTitle}
            />
            <HeroGrid featuredArticles={homepageArticles.hero} />
          </div>
        </section>
      )}

      {/* 3. 推荐文章（白底分区） */}
      {hasProducts && homepageArticles.destinations.length > 0 && (
        <section className="py-14 md:py-20 bg-brand-surface border-y border-slate-200/80">
          <div className="container mx-auto px-4">
            <SectionHeading
              eyebrow={copy.destinationsEyebrow}
              title={copy.destinationsTitle}
              subtitle={copy.destinationsSubtitle}
              linkHref={primaryCategory ? `/category/${primaryCategory.slug}` : '/'}
              linkText="View All"
            />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {homepageArticles.destinations.slice(0, 6).map((article) => (
                <div key={article.slug} className="h-full">
                  <ArticleCard article={article} showExcerpt={true} showReadingTime={true} showAuthor={false} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. 指南分区 */}
      {hasGuides && homepageArticles.guides.length > 0 && (
        <section className="py-14 md:py-20 bg-brand-bg">
          <div className="container mx-auto px-4">
            <SectionHeading
              eyebrow={copy.guidesEyebrow}
              title={copy.guidesTitle}
              linkHref={`/category/${guidesCategory.slug}`}
              linkText="All Guides"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {homepageArticles.guides.map((article) => (
                <div key={article.slug} className="h-full">
                  <ArticleCard article={article} showExcerpt={true} showReadingTime={false} showAuthor={false} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. 最新文章（白底分区） */}
      {homepageArticles.latest.length > 0 && (
        <section className="py-14 md:py-20 bg-brand-surface border-t border-slate-200/80">
          <div className="container mx-auto px-4">
            <SectionHeading
              eyebrow={copy.latestEyebrow}
              title={copy.latestTitle}
              linkHref="/"
              linkText="View All"
            />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {homepageArticles.latest.map((article) => (
                <div key={article.slug} className="h-full">
                  <ArticleCard article={article} showExcerpt={true} showReadingTime={true} showAuthor={true} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. 空状态 */}
      {articles.length === 0 && (
        <section className="py-32">
          <div className="container mx-auto px-4">
            <div className="text-center max-w-2xl mx-auto">
              <p className="flex items-center justify-center gap-3 text-[11px] font-bold tracking-[0.3em] uppercase text-brand-primary mb-5">
                <span className="inline-block h-[3px] w-8 bg-brand-accent" aria-hidden="true" />
                Coming Soon
                <span className="inline-block h-[3px] w-8 bg-brand-accent" aria-hidden="true" />
              </p>
              <h2 className="text-h2 mb-4 text-brand-dark tracking-tight">
                {copy.emptyStateTitle}
              </h2>
              <p className="text-lg text-slate-600 mb-8 leading-relaxed">
                {copy.emptyStateDescription}
              </p>
              <div className="flex items-center justify-center gap-6 text-sm text-slate-500">
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-brand-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>Weekly Updates</span>
                </div>
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-brand-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>Expert Testing</span>
                </div>
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-brand-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  <span>Unbiased Reviews</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 7. Newsletter（品牌色实底锚点） */}
      <NewsletterSubscribe
        title={copy.newsletterTitle}
        description={copy.newsletterDescription}
      />
    </div>
  );
}

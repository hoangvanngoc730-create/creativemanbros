/**
 * 首屏精选网格 —— 杂志式 2+1+1 布局
 * 图片+遮罩统一风格，分类章替代营销标签
 */

import { Article } from '@/types/article';
import Link from 'next/link';
import Image from 'next/image';
import { Clock } from 'lucide-react';
import { categoryName } from '@/config/site.config';

interface HeroGridProps {
  featuredArticles: Article[];
}

export function HeroGrid({ featuredArticles }: HeroGridProps) {
  if (!featuredArticles || featuredArticles.length === 0) {
    return null;
  }

  const mainArticle = featuredArticles[0];
  const sideArticles = featuredArticles.slice(1, 3);

  return (
    <section>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* 主文章 */}
        <div className="relative overflow-hidden rounded-2xl group min-h-[320px] md:min-h-[460px] shadow-soft">
          <Link href={`/article/${mainArticle.slug}`} className="absolute inset-0">
            <div className="absolute inset-0 bg-gradient-to-br from-brand-primary to-brand-secondary" />
            {mainArticle.featuredImage && (
              <Image
                src={mainArticle.featuredImage}
                alt={mainArticle.title}
                fill
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                sizes="(max-width: 768px) 100vw, 50vw"
                priority
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8 text-white">
              <span className="inline-flex items-center px-2.5 py-1 mb-4 bg-white/95 rounded-md text-[11px] font-bold uppercase tracking-wider text-brand-dark">
                {categoryName(mainArticle.category)}
              </span>
              <h2 className="font-serif text-2xl md:text-4xl font-bold leading-tight group-hover:text-brand-accent transition-colors duration-300 line-clamp-2 text-balance">
                {mainArticle.title}
              </h2>
              <p className="mt-3 text-sm text-white/75 line-clamp-2 max-w-xl leading-relaxed">
                {mainArticle.excerpt}
              </p>
              <div className="mt-4 flex items-center gap-4 text-xs text-white/60">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3 w-3" />
                  {Math.max(1, Math.ceil(mainArticle.content.length / 400))} min read
                </span>
                <span>{mainArticle.author}</span>
              </div>
            </div>
          </Link>
        </div>

        {/* 侧边文章（2 张竖排） */}
        <div className="grid grid-rows-2 gap-5">
          {sideArticles.map((article) => (
            <div
              key={article.slug}
              className="relative overflow-hidden rounded-2xl group min-h-[150px] md:min-h-[220px] shadow-soft"
            >
              <Link href={`/article/${article.slug}`} className="absolute inset-0">
                <div className="absolute inset-0 bg-gradient-to-br from-brand-secondary to-brand-primary" />
                {article.featuredImage && (
                  <Image
                    src={article.featuredImage}
                    alt={article.title}
                    fill
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                    sizes="(max-width: 768px) 100vw, 50vw"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-5 text-white">
                  <span className="inline-flex items-center px-2 py-0.5 mb-3 bg-white/95 rounded text-[10px] font-bold uppercase tracking-wider text-brand-dark">
                    {categoryName(article.category)}
                  </span>
                  <h3 className="font-serif text-lg md:text-xl font-bold leading-snug group-hover:text-brand-accent transition-colors duration-300 line-clamp-2">
                    {article.title}
                  </h3>
                  <div className="mt-2.5 flex items-center gap-3 text-[11px] text-white/60">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3 w-3" />
                      {Math.max(1, Math.ceil(article.content.length / 400))} min
                    </span>
                    <span>{article.author}</span>
                  </div>
                </div>
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * 文章卡片组件 —— 浅色编辑风
 * 白卡 + 品牌色分类章 + 悬浮微动效；与全站浅色主题一致
 */

import { Article } from '@/types/article';
import Link from 'next/link';
import { Clock, User, Star, Tag } from 'lucide-react';
import { categoryName } from '@/config/site.config';

interface ArticleCardProps {
  article: Article;
  showExcerpt?: boolean;
  showReadingTime?: boolean;
  showAuthor?: boolean;
  className?: string;
}

export function ArticleCard({
  article,
  showExcerpt = true,
  showReadingTime = true,
  showAuthor = true,
  className = '',
}: ArticleCardProps) {
  const readingTime = Math.max(1, Math.ceil(article.content.length / 400));

  return (
    <Link
      href={`/article/${article.slug}`}
      className={`block group ${className}`}
    >
      <article className="flex flex-col h-full bg-white rounded-xl overflow-hidden border border-slate-200/80 shadow-sm hover:shadow-xl hover:shadow-slate-900/5 hover:-translate-y-1 transition-all duration-300 ease-out">
        {/* 图片区 */}
        <div className="relative aspect-[16/10] overflow-hidden bg-brand-bg">
          {article.featuredImage && !article.featuredImage.includes('/images/') ? (
            <img
              src={article.featuredImage}
              alt={article.title}
              className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-brand-bg to-brand-light/40 text-brand-light">
              <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          )}

          {/* 分类章 */}
          <div className="absolute bottom-3 left-3 z-10">
            <span className="inline-flex items-center px-2.5 py-1 bg-white/95 backdrop-blur-sm rounded-md text-[11px] font-bold uppercase tracking-wider text-brand-primary shadow-sm">
              {categoryName(article.category)}
            </span>
          </div>

          {/* 评分角标 */}
          {typeof article.rating === 'number' && (
            <div className="absolute top-3 right-3 z-10">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-900/85 backdrop-blur-sm rounded-md text-xs font-bold text-white shadow-sm">
                <Star className="h-3 w-3 text-amber-400 fill-amber-400" />
                {article.rating.toFixed(1)}
              </span>
            </div>
          )}
        </div>

        {/* 内容区 */}
        <div className="flex flex-col flex-1 p-5">
          <h3 className="font-serif text-lg md:text-xl font-bold text-brand-dark leading-snug group-hover:text-brand-primary transition-colors duration-200 line-clamp-2 tracking-tight">
            {article.title}
          </h3>

          {showExcerpt && article.excerpt && (
            <p className="mt-2 text-sm text-slate-600 line-clamp-2 leading-relaxed">
              {article.excerpt}
            </p>
          )}

          {/* 底部元信息行 */}
          <div className="mt-4 pt-3 border-t border-slate-100 mt-auto flex items-center gap-3 text-xs text-slate-500">
            {showAuthor && article.author && (
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                <User className="h-3 w-3" />
                <span className="truncate max-w-[10rem]">{article.author}</span>
              </span>
            )}
            {showReadingTime && (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3 w-3" />
                {readingTime} min
              </span>
            )}
            <span className="ml-auto text-slate-400">
              {new Date(article.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </span>
          </div>

          {/* 价格行 */}
          {article.price && (
            <div className="mt-3 flex items-center gap-2 text-sm font-bold text-brand-dark">
              <Tag className="h-3.5 w-3.5 text-brand-primary" />
              <span>{article.price}</span>
            </div>
          )}
        </div>
      </article>
    </Link>
  );
}

/**
 * 紧凑型文章卡片 - 浅色行式布局
 */
export function ArticleCardCompact({ article }: { article: Article }) {
  return (
    <Link
      href={`/article/${article.slug}`}
      className="block group"
    >
      <article className="flex gap-3 p-3 rounded-xl hover:bg-white hover:shadow-sm border border-transparent hover:border-slate-200 transition-all duration-200">
        <div className="relative w-20 h-20 flex-shrink-0 rounded-lg overflow-hidden bg-brand-bg">
          {article.featuredImage ? (
            <img
              src={article.featuredImage}
              alt={article.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-brand-light">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="font-serif text-sm font-bold text-brand-dark leading-snug group-hover:text-brand-primary transition-colors duration-200 line-clamp-2">
            {article.title}
          </h4>
          <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500">
            <span className="font-medium text-slate-600">{categoryName(article.category)}</span>
            <span aria-hidden="true">·</span>
            <span>{Math.max(1, Math.ceil(article.content.length / 400))} min</span>
          </div>
        </div>
      </article>
    </Link>
  );
}

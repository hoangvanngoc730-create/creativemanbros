/**
 * 文章详情页
 * 静态导出：构建期全量预渲染所有文章页
 */

// 静态导出：未列入 generateStaticParams 的 slug 直接 404
export const dynamic = 'force-static';
export const dynamicParams = false;

import { notFound } from 'next/navigation';
import { getArticleBySlug, getAllArticles } from '@/lib/content';
import { siteConfig, categoryName } from '@/config/site.config';
import { ArticleContent } from '@/components/ArticleContent';

export async function generateStaticParams() {
  const articles = await getAllArticles();
  return articles.map((article) => ({
    slug: article.slug,
  }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);

  if (!article) {
    return {
      title: 'Article Not Found',
    };
  }

  return {
    title: article.title,
    description: article.excerpt,
    openGraph: {
      title: article.title,
      description: article.excerpt,
      images: [article.featuredImage],
      type: 'article',
    },
  };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getArticleBySlug(slug);

  if (!article) {
    notFound();
  }

  return (
    <article className="min-h-screen bg-white">
      {/* Hero Section（无配图/占位路径时用统一占位封面，避免空白 hero） */}
      <div className="relative h-[60vh] overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${article.featuredImage && !article.featuredImage.startsWith('/images/') ? article.featuredImage : '/images/placeholder-cover.svg'})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 p-8 text-white">
          <div className="container mx-auto">
            <div className="max-w-4xl">
              <span className="inline-block px-3 py-1 mb-4 text-xs font-bold tracking-[0.15em] uppercase bg-brand-accent text-slate-900 rounded-full">
                {categoryName(article.category)}
              </span>
              <h1 className="font-serif text-4xl md:text-6xl font-bold mb-4" style={{ fontFamily: 'var(--font-serif)' }}>
                {article.title}
              </h1>
              <div className="flex items-center gap-4 text-sm">
                <span>By {article.author}</span>
                <span>•</span>
                <span>{new Date(article.date).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Article Content */}
      <div className="container mx-auto px-4 py-12">
        <div className="max-w-4xl mx-auto">
          <ArticleContent content={article.content} />

          {/* Tags */}
          {article.tags && article.tags.length > 0 && (
            <div className="mt-12 pt-8 border-t">
              <h3 className="font-semibold mb-4 text-gray-900">Tags</h3>
              <div className="flex flex-wrap gap-2">
                {article.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1 text-sm bg-gray-100 text-gray-900 rounded-full"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Author Info */}
      <div className="container mx-auto px-4 pb-12">
        <div className="max-w-4xl mx-auto">
          <div className="bg-brand-light rounded-xl p-8">
            <h3 className="font-serif text-2xl font-bold mb-2">About the Author</h3>
            <p className="text-muted-foreground mb-4">{article.author}</p>
            <p className="text-sm text-muted-foreground">
              {article.author} is a contributor at {siteConfig.name}, covering product reviews, hands-on testing, and buying advice.
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}

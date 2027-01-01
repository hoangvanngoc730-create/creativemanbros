/**
 * 站点页脚 —— 深色收尾锚点（与页头呼应）
 */

import { SiteConfig } from '@/types/article';
import Link from 'next/link';

interface SiteFooterProps {
  site: SiteConfig;
}

export function SiteFooter({ site }: SiteFooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-brand-dark text-white">
      <div className="container mx-auto px-4 py-14 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
          {/* 品牌区 */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2.5">
              <img
                src="/logo.svg"
                alt={site.name}
                className="h-9 w-9 rounded-lg shrink-0"
              />
              <span className="font-serif text-lg font-bold tracking-tight">
                {site.name}
              </span>
            </div>
            <p className="text-sm text-white/60 leading-relaxed max-w-xs">
              {site.description}
            </p>
          </div>

          {/* 分类 */}
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/50 mb-4">
              Categories
            </h3>
            <ul className="space-y-2.5 text-sm">
              {site.categories.map((category) => (
                <li key={category.id}>
                  <Link
                    href={`/category/${category.slug}`}
                    className="text-white/70 hover:text-white transition-colors"
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* 快速链接 */}
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/50 mb-4">
              Quick Links
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/" className="text-white/70 hover:text-white transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/about" className="text-white/70 hover:text-white transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/how-we-test" className="text-white/70 hover:text-white transition-colors">
                  How We Test
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-white/70 hover:text-white transition-colors">
                  Contact
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="text-white/70 hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/affiliate-disclosure" className="text-white/70 hover:text-white transition-colors">
                  Affiliate Disclosure
                </Link>
              </li>
            </ul>
          </div>

          {/* 内容入口 */}
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/50 mb-4">
              More
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link href="/rss.xml" className="text-white/70 hover:text-white transition-colors">
                  RSS Feed
                </Link>
              </li>
              <li>
                <Link href="/how-we-test" className="text-white/70 hover:text-white transition-colors">
                  Our Review Process
                </Link>
              </li>
              <li>
                <Link href="/contact" className="text-white/70 hover:text-white transition-colors">
                  Tips &amp; Feedback
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* 底部版权 */}
        <div className="mt-12 pt-8 border-t border-white/10 text-sm text-white/50">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <p>
              © {currentYear} {site.name}. All rights reserved.
            </p>
            <div className="flex gap-5">
              <Link href="/privacy" className="hover:text-white/80 transition-colors">
                Privacy Policy
              </Link>
              <Link href="/terms" className="hover:text-white/80 transition-colors">
                Terms of Service
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

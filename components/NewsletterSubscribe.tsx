/**
 * Newsletter 订阅组件 —— 品牌色实底锚点段
 */

'use client';

import { useState } from 'react';

interface NewsletterSubscribeProps {
  title?: string;
  description?: string;
  placeholder?: string;
  buttonText?: string;
}

export function NewsletterSubscribe({
  title = 'Subscribe for Updates',
  description = 'Get the latest reviews, buying guides, and exclusive deals',
  placeholder = 'Enter your email address',
  buttonText = 'Subscribe Now',
}: NewsletterSubscribeProps) {
  const [email, setEmail] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // 这里添加实际的订阅逻辑
    setIsSubscribed(true);
    setTimeout(() => setIsSubscribed(false), 3000);
  };

  return (
    <section className="bg-brand-primary text-white">
      <div className="container mx-auto px-4 py-16 md:py-20">
        <div className="max-w-2xl mx-auto text-center">
          {/* 眉题短线 */}
          <p className="flex items-center justify-center gap-3 text-[11px] font-bold tracking-[0.25em] uppercase text-white/70 mb-4">
            <span className="inline-block h-[3px] w-8 bg-white/60" aria-hidden="true" />
            Newsletter
            <span className="inline-block h-[3px] w-8 bg-white/60" aria-hidden="true" />
          </p>

          <h2 className="font-serif text-3xl md:text-5xl font-bold mb-4 tracking-tight text-balance">
            {title}
          </h2>

          <p className="text-base md:text-lg text-white/80 mb-8 max-w-xl mx-auto leading-relaxed">
            {description}
          </p>

          {/* 表单 */}
          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={placeholder}
              required
              aria-label="Email address"
              className="flex-1 px-5 py-3.5 rounded-full text-brand-dark bg-white placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-white/30"
            />
            <button
              type="submit"
              className="px-7 py-3.5 bg-brand-dark hover:bg-black/80 text-white font-bold rounded-full transition-colors duration-300 whitespace-nowrap text-sm tracking-wide"
            >
              {buttonText}
            </button>
          </form>

          {/* 成功提示 */}
          {isSubscribed && (
            <div className="mt-6 p-4 bg-white/15 rounded-lg inline-block" role="status">
              <p className="font-semibold">✓ Successfully subscribed! Thank you for joining us.</p>
            </div>
          )}

          <p className="mt-6 text-xs text-white/60">
            We respect your privacy and you can unsubscribe at any time.
          </p>
        </div>
      </div>
    </section>
  );
}

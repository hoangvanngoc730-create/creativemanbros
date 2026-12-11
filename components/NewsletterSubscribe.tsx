/**
 * Newsletter 订阅组件 —— 品牌色实底锚点段
 * 表单提交 → POST /api/subscribe（Cloudflare Pages Function → Resend）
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
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'loading') return;
    setStatus('loading');
    setErrorMsg('');
    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, site: document.title.split('|').pop()?.trim() || 'our newsletter' }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setStatus('success');
        setEmail('');
      } else {
        setStatus('error');
        setErrorMsg(data.error || 'Something went wrong. Please try again.');
      }
    } catch {
      setStatus('error');
      setErrorMsg('Network error. Please try again.');
    }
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

          {status === 'success' ? (
            <div className="p-5 bg-white/15 rounded-2xl" role="status">
              <p className="font-semibold text-lg">✓ You're subscribed!</p>
              <p className="text-white/80 text-sm mt-1.5">Check your inbox for a welcome email.</p>
            </div>
          ) : (
            <>
              <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setStatus('idle'); }}
                  placeholder={placeholder}
                  required
                  aria-label="Email address"
                  className="flex-1 px-5 py-3.5 rounded-full text-brand-dark bg-white placeholder:text-slate-400 focus:outline-none focus:ring-4 focus:ring-white/30"
                />
                <button
                  type="submit"
                  disabled={status === 'loading'}
                  className="px-7 py-3.5 bg-brand-dark hover:bg-black/80 disabled:opacity-60 text-white font-bold rounded-full transition-colors duration-300 whitespace-nowrap text-sm tracking-wide"
                >
                  {status === 'loading' ? 'Subscribing...' : buttonText}
                </button>
              </form>

              {status === 'error' && (
                <p className="mt-4 text-sm text-white/90 bg-white/10 rounded-lg px-4 py-2 inline-block" role="alert">
                  {errorMsg}
                </p>
              )}
            </>
          )}

          <p className="mt-6 text-xs text-white/60">
            We respect your privacy and you can unsubscribe at any time.
          </p>
        </div>
      </div>
    </section>
  );
}

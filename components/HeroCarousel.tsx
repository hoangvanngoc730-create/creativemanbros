/**
 * 首页 Banner 轮播 —— 电影感编辑布局
 * 左下角非对称文案、序号计数、进度条式指示器、悬停暂停
 */

'use client';

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';

export interface HeroSlide {
  title: string;
  subtitle: string;
  description: string;
  image?: string;
  ctaText: string;
  ctaLink: string;
}

interface HeroCarouselProps {
  slides: HeroSlide[];
  interval?: number;
}

export function HeroCarousel({ slides, interval = 6000 }: HeroCarouselProps) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;

  const next = useCallback(() => setActive((i) => (i + 1) % count), [count]);
  const prev = useCallback(() => setActive((i) => (i - 1 + count) % count), [count]);

  useEffect(() => {
    if (paused || count <= 1) return;
    const timer = setInterval(next, interval);
    return () => clearInterval(timer);
  }, [paused, count, next, interval]);

  if (count === 0) return null;

  return (
    <section
      className="relative h-[70vh] min-h-[520px] overflow-hidden bg-brand-dark"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* 背景幻灯片 */}
      {slides.map((slide, index) => (
        <div
          key={slide.ctaLink}
          className="absolute inset-0 transition-opacity duration-1000 ease-out"
          style={{ opacity: index === active ? 1 : 0 }}
          aria-hidden={index !== active}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-brand-primary to-brand-secondary" />
          {slide.image && (
            <Image
              src={slide.image}
              alt={slide.title}
              fill
              className="object-cover"
              priority={index === 0}
              sizes="100vw"
            />
          )}
          {/* 双向遮罩：底部重 + 左侧暗角，保证文字可读 */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/10" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/50 via-transparent to-transparent" />
        </div>
      ))}

      {/* 文案：左下角非对称 */}
      <div className="relative h-full flex items-end">
        <div className="container mx-auto px-4 pb-16 md:pb-24 w-full">
          {slides.map((slide, index) => (
            <div
              key={`content-${slide.ctaLink}`}
              className="transition-all duration-700 ease-out"
              style={{
                opacity: index === active ? 1 : 0,
                transform: index === active ? 'translateY(0)' : 'translateY(16px)',
                pointerEvents: index === active ? 'auto' : 'none',
                position: index === active ? 'relative' : 'absolute',
                top: 0, left: 0,
              }}
              aria-hidden={index !== active}
            >
              <div className="max-w-2xl text-white">
                {/* 眉题：短线 + 大写 */}
                <p className="flex items-center gap-3 text-[11px] md:text-xs font-bold tracking-[0.25em] uppercase text-white/80 mb-4">
                  <span className="inline-block h-[3px] w-8 bg-brand-accent" aria-hidden="true" />
                  {slide.subtitle}
                </p>

                <h1 className="font-serif text-3xl md:text-5xl lg:text-6xl font-bold leading-[1.08] tracking-tight line-clamp-3 text-balance">
                  {slide.title}
                </h1>

                <p className="mt-4 md:mt-5 text-base md:text-lg text-white/75 max-w-xl leading-relaxed line-clamp-2">
                  {slide.description}
                </p>

                <div className="mt-6 md:mt-8 flex flex-wrap items-center gap-4">
                  <Link
                    href={slide.ctaLink}
                    className="inline-flex items-center gap-2 px-7 py-3.5 bg-white text-brand-dark font-bold rounded-full hover:bg-brand-accent hover:text-white transition-colors duration-300 text-sm tracking-wide"
                  >
                    {slide.ctaText}
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 左右箭头 */}
      {count > 1 && (
        <>
          <button
            onClick={prev}
            aria-label="Previous slide"
            className="hidden md:flex absolute left-4 bottom-24 z-10 w-11 h-11 rounded-full bg-white/10 hover:bg-white/25 backdrop-blur-sm border border-white/20 text-white items-center justify-center transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
          </button>
          <button
            onClick={next}
            aria-label="Next slide"
            className="hidden md:flex absolute right-4 bottom-24 z-10 w-11 h-11 rounded-full bg-white/10 hover:bg-white/25 backdrop-blur-sm border border-white/20 text-white items-center justify-center transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </>
      )}

      {/* 底部：序号 + 进度条指示器 */}
      {count > 1 && (
        <div className="absolute bottom-0 left-0 right-0 z-10">
          <div className="container mx-auto px-4 pb-6">
            <div className="flex items-center gap-5">
              <span className="font-mono text-xs text-white/60 tracking-widest">
                {String(active + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
              </span>
              <div className="flex items-center gap-2">
                {slides.map((slide, index) => (
                  <button
                    key={`dot-${slide.ctaLink}`}
                    onClick={() => setActive(index)}
                    aria-label={`Go to slide ${index + 1}`}
                    className={`h-[3px] rounded-full transition-all duration-500 ${
                      index === active ? 'w-12 bg-white' : 'w-6 bg-white/30 hover:bg-white/60'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

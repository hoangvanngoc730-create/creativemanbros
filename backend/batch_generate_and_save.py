#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
批量文章生成并保存为 Markdown 文件（AI 引擎：DeepSeek）

流程：
  分类轮换（ARTICLES_PER_DAY 限量模式 / 全量模式）
    → 策略1：RSS 采集 + DeepSeek 改写
    → 策略2：DeepSeek 直接生成（RSS 无素材时）
    → 图源搜索（Unsplash → Pexels → Pixabay 多源降级）
    → 下载图片上传 Cloudflare R2
    → 写入 content/articles/<分类>/YYYY-MM-DD-slug.md
    → 调用 scripts/build-data.mjs 重建 lib/articles-data.json

配置：backend/.env（模板见 .env.example）、backend/categories.json（分类与选题关键词）
"""

import os
import sys
import json
import random
import requests
import feedparser
from datetime import datetime
from dotenv import load_dotenv
from openai import OpenAI

# Windows 控制台 UTF-8（防止中文乱码）
if sys.platform == 'win32':
    import io
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', line_buffering=True)
    sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8', line_buffering=True)

# 加载环境变量（backend/.env）
load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), '.env'))

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from smart_image_finder import SmartImageFinder

BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.dirname(BACKEND_DIR)


def load_site_config():
    """加载站点配置（backend/categories.json）

    新结构（dict）：{ market, industry, rss_sources, categories: [...] }
    旧结构（list）：仅分类数组，market/industry/RSS 用默认值
    """
    path = os.path.join(BACKEND_DIR, 'categories.json')
    with open(path, 'r', encoding='utf-8') as f:
        data = json.load(f)

    if isinstance(data, dict):
        categories = data.get('categories', [])
        meta = {
            'market': data.get('market', 'UK'),
            'industry': data.get('industry', 'consumer products'),
            'rss_sources': data.get('rss_sources', []),
        }
    else:
        categories = data
        meta = {'market': 'UK', 'industry': 'consumer products', 'rss_sources': []}

    if not categories:
        raise ValueError("backend/categories.json 为空，请至少配置一个分类")
    return categories, meta


class BatchArticleSaver:
    """批量文章生成器 - 保存为文件"""

    def __init__(self):
        """初始化配置"""
        self.api_key = os.getenv('DEEPSEEK_API_KEY')
        self.api_base = os.getenv('DEEPSEEK_API_BASE', 'https://api.deepseek.com')
        if not self.api_key:
            raise ValueError(
                "DEEPSEEK_API_KEY 未配置 —— 请复制 backend/.env.example 为 backend/.env 并填入密钥"
            )

        # DeepSeek 客户端（OpenAI 兼容协议）
        self.client = OpenAI(api_key=self.api_key, base_url=self.api_base)

        # 图片查找器（未配任何图源密钥时降级为无图模式）
        try:
            self.image_finder = SmartImageFinder()
        except ValueError as e:
            print(f"⚠️  {str(e)}")
            print("⚠️  以无图模式运行（featuredImage 留空，前端显示占位图）")
            self.image_finder = None

        # 分类与站点元信息（行业/目标市场/行业 RSS 源）
        self.categories, self.site_meta = load_site_config()
        self.market = self.site_meta['market']
        self.industry = self.site_meta['industry']

        # 文章署名（可选）
        self.author = os.getenv('SITE_AUTHOR', 'Editorial Team')

        # 可选：卡片展示的评分/价格（不配置则由 AI 每篇独立生成）
        self.default_rating = os.getenv('ARTICLE_RATING')
        self.default_price = os.getenv('ARTICLE_PRICE')

        # 内容目录
        self.content_dir = os.path.join(REPO_ROOT, 'content', 'articles')

        # 跟踪已使用的图片URL，避免重复
        self.used_images = set()

        # RSS源配置（策略1 的素材来源）：优先站点 categories.json 的行业源
        self.rss_sources = self.site_meta['rss_sources'] or [
            'https://www.theverge.com/rss/index.xml',
            'https://www.wired.com/feed/rss',
            'https://techcrunch.com/feed/',
            'https://www.cnet.com/rss/news/',
            'https://www.engadget.com/rss.xml'
        ]

    # ------------------------------------------------------------------
    # 文章生成（DeepSeek）
    # ------------------------------------------------------------------

    def generate_article_with_ai(self, category, keywords):
        """DeepSeek 直接生成文章，返回内容和图片搜索关键词"""
        try:
            prompt = f"""You are a veteran product reviewer and comparison shopper. Write an original, in-depth review article for a consumer review website.

Website industry: {self.industry}
Category: {category['name']}
Topic/angle: {keywords}
Target market: {self.market} (use {self.market} spelling, currency and shopping context)

Structure (clean Markdown, 1500-2000 words):
1. H1 title — a specific, search-friendly review or comparison title (e.g. "Best X for Y" / "X vs Y: Which Should You Buy")
2. Introduction (~150 words) — what this covers, who it's for, how we judge value
3. Top 3 Product Recommendations — H2 per product: detailed assessment (performance, build, running costs), realistic price range
4. Comparison table (Markdown table) — key specs, features and prices side by side
5. Pros & Cons — bullet lists
6. Buying Guide — who should buy what, budget tiers, what to avoid
7. Conclusion & Final Verdict — one clear overall recommendation

Hard rules:
- EVERGREEN content: do NOT mention any specific year, month, season, "latest" or current events
- No dates, no model-year references, no "as of writing"
- The H1 title must NOT contain any year (no "2026 Guide" style titles) and must NOT use the generic phrase "Product Review" — write a specific, natural title instead
- Honest, specific and practical; write like you have hands-on experience with the products
- Target {self.market} audience with realistic local pricing

After the article, output these three lines (required, each on its own line):
RATING: <overall score out of 5, one decimal, e.g. 4.6>
PRICE: <typical price range, e.g. "£299-£499">
IMAGE_KEYWORD: <best image search phrase for this article>

Generate the complete article now."""

            response = self.client.chat.completions.create(
                model='deepseek-flash',
                messages=[
                    {'role': 'system', 'content': f"You are an expert {category['name']} reviewer with 10 years of experience."},
                    {'role': 'user', 'content': prompt}
                ],
                temperature=0.8,
                max_tokens=3500,
                extra_body={'thinking': {'type': 'disabled'}},
            )

            if response.choices:
                content = response.choices[0].message.content
                return self._split_content_and_keyword(content, keywords)
            return None

        except Exception as e:
            print(f"✗ AI生成失败: {str(e)}")
            return None

    def generate_article_from_rss(self, category, keywords):
        """RSS采集 + DeepSeek改写（策略1，素材更真实）"""
        try:
            print(f"  📰 尝试RSS采集模式...")

            # 从RSS源采集文章
            collected_articles = []
            for rss_url in self.rss_sources[:3]:
                try:
                    feed = feedparser.parse(rss_url)
                    for entry in feed.entries[:2]:
                        title = entry.get('title', '')
                        summary = entry.get('summary', '')
                        if title and summary:
                            collected_articles.append({
                                'title': title,
                                'summary': summary,
                                'link': entry.get('link', '')
                            })
                except Exception:
                    print(f"    ✗ RSS源失败: {rss_url[:50]}...")

            if not collected_articles:
                print(f"    ✗ RSS采集无结果")
                return None

            # 选择最相关的一篇（关键词匹配）
            best_article = None
            best_score = 0
            for article in collected_articles:
                score = 0
                for keyword in keywords.split()[:3]:
                    if keyword.lower() in article['title'].lower() or keyword.lower() in article['summary'].lower():
                        score += 1
                if score > best_score:
                    best_score = score
                    best_article = article

            if not best_article:
                best_article = collected_articles[0]

            print(f"    ✓ 采集到文章: {best_article['title'][:60]}...")

            year = datetime.now().year
            # 用AI改写这篇文章
            prompt = f"""You are a veteran product reviewer. Rewrite the following reference material into an ORIGINAL, in-depth product review for a consumer review website.

Website industry: {self.industry}
Category: {category['name']}
Topic/angle: {keywords}
Target market: {self.market} (use {self.market} spelling, currency and shopping context)

Reference material (use for facts and angles only — do NOT copy phrasing):
Title: {best_article['title']}
Summary: {best_article['summary']}

Structure (clean Markdown, 1500-2000 words):
1. H1 title — a specific, search-friendly review or comparison title
2. Introduction (~150 words) — what this covers, who it's for
3. Top 3 Product Recommendations — H2 per product with detailed assessment and realistic price range
4. Comparison table (Markdown table) — key specs, features and prices side by side
5. Pros & Cons — bullet lists
6. Buying Guide — who should buy what, budget tiers, what to avoid
7. Conclusion & Final Verdict — one clear overall recommendation

Hard rules:
- ORIGINAL content only (reference is for facts, not phrasing)
- EVERGREEN: do NOT mention any specific year, month, season, "latest" or current events
- The H1 title must NOT contain any year and must NOT use the generic phrase "Product Review"
- Target {self.market} audience with realistic local pricing

After the article, output these three lines (required, each on its own line):
RATING: <overall score out of 5, one decimal, e.g. 4.6>
PRICE: <typical price range, e.g. "£299-£499">
IMAGE_KEYWORD: <best image search phrase for this article>

Generate the complete article now."""

            response = self.client.chat.completions.create(
                model="deepseek-flash",
                messages=[
                    {'role': 'system', 'content': f"You are an expert {category['name']} reviewer. Create ORIGINAL content based on reference material."},
                    {'role': 'user', 'content': prompt}
                ],
                temperature=0.7,
                max_tokens=4000,
                extra_body={'thinking': {'type': 'disabled'}},
            )

            if response.choices:
                content = response.choices[0].message.content
                result = self._split_content_and_keyword(content, keywords)
                if result:
                    print(f"    ✓ AI改写完成")
                return result
            return None

        except Exception as e:
            print(f"    ✗ RSS+AI改写失败: {str(e)}")
            return None

    def _split_content_and_keyword(self, content, fallback_keyword):
        """从 AI 输出中分离正文与评测元数据（评分/价格/图片关键词），元数据行不留在正文里"""
        import re

        rating = None
        price = None
        image_keyword = fallback_keyword

        # RATING: 4.6（钳制到 3.4-4.9，低于 3.4 的差评不利于导购站观感）
        m = re.search(r'^RATING:\s*([0-9](?:\.\d+)?)\s*$', content, re.MULTILINE)
        if m:
            try:
                rating = max(3.4, min(4.9, round(float(m.group(1)), 1)))
            except ValueError:
                rating = None
            content = content.replace(m.group(0) + '\n', '').replace(m.group(0), '')

        # PRICE: £299-£499
        m = re.search(r'^PRICE:\s*(.+?)\s*$', content, re.MULTILINE)
        if m:
            price = m.group(1).strip()[:40]
            content = content.replace(m.group(0) + '\n', '').replace(m.group(0), '')

        # IMAGE_KEYWORD: xxx（原有的图片关键词协议）
        if 'IMAGE_KEYWORD:' in content:
            parts = content.split('IMAGE_KEYWORD:')
            content = parts[0]
            if len(parts) > 1 and parts[1].strip():
                image_keyword = parts[1].strip()

        return {
            'content': content.strip(),
            'image_keyword': image_keyword,
            'rating': rating,
            'price': price,
        }

    def _backfill_date(self):
        """发布日期回填：随机分布到过去 3-24 个月（近密远疏），让时间线像长期运营的站点

        分布：0-3 月 30% / 4-12 月 40% / 13-24 月 30%
        """
        from datetime import timedelta
        r = random.random()
        if r < 0.3:
            delta_days = random.randint(4, 90)
        elif r < 0.7:
            delta_days = random.randint(91, 365)
        else:
            delta_days = random.randint(366, 730)
        d = datetime.now() - timedelta(days=delta_days)
        return d.strftime('%Y-%m-%d')

    def extract_title_from_content(self, content):
        """从AI生成的内容中提取标题"""
        for line in content.split('\n'):
            line = line.strip()
            if line.startswith('# ') and not line.startswith('##'):
                return line.replace('# ', '').strip()
        return "Comprehensive Product Review"

    # ------------------------------------------------------------------
    # 图片：搜索 → 下载 → 上传 R2
    # ------------------------------------------------------------------

    def find_unique_image(self, keywords, category_slug):
        """查找并上传图片到R2，返回R2 URL（链路失败时返回站内占位封面 /images/placeholder-cover.svg，前端渲染兜底）"""
        PLACEHOLDER = '/images/placeholder-cover.svg'
        try:
            print(f"  🔍 搜索图片: {keywords}")

            if not self.image_finder:
                print(f"  ⚠️  未配置图源，使用占位封面")
                return PLACEHOLDER

            images = self.image_finder.search_all_sources(keywords, per_page=20, shuffle=True)

            if not images or len(images) == 0:
                print(f"  ⚠️  未搜到图片，使用占位封面")
                return PLACEHOLDER

            # 智能随机策略：过滤高分辨率 → 优先未使用 → 随机选择
            high_quality_images = [
                img for img in images
                if img.get('width', 0) >= 1000 and img.get('height', 0) >= 600
            ]
            if not high_quality_images:
                high_quality_images = images[:int(len(images) * 0.8)]

            print(f"  📊 高质量图片: {len(high_quality_images)}/{len(images)}张")

            available_images = [
                img for img in high_quality_images
                if img['urls']['regular'] not in self.used_images
            ]
            if not available_images:
                available_images = high_quality_images
                print(f"  🔄 所有图片都已使用，重新随机选择")

            selected_image = random.choice(available_images)
            source_url = selected_image['urls']['regular']

            # 下载并上传到R2
            print(f"  ⬇️  下载并上传到R2...")
            r2_url = self.upload_to_r2_from_url(source_url, keywords, category_slug)

            if r2_url:
                self.used_images.add(source_url)
                photographer = selected_image.get('user', {}).get('name', 'unknown')
                source = selected_image.get('source', 'unknown')
                resolution = f"{selected_image.get('width', 0)}x{selected_image.get('height', 0)}"
                print(f"  ✓ 上传成功 (来源: {source}, 摄影师: {photographer}, 分辨率: {resolution})")
                return r2_url

            # R2上传失败，尝试备选图片
            print(f"  ⚠️  R2上传失败，尝试其他图片")
            for img in available_images[:5]:
                alt_url = img['urls']['regular']
                if alt_url != source_url:
                    r2_url = self.upload_to_r2_from_url(alt_url, keywords, category_slug)
                    if r2_url:
                        self.used_images.add(alt_url)
                        print(f"  ✓ 备选上传成功 (来源: {img.get('source', 'unknown')})")
                        return r2_url

            # 全部失败：R2 未配置时直接引用原始图源 URL
            print(f"  ⚠️  R2上传失败，直接使用图源URL")
            return source_url

        except Exception as e:
            print(f"  ⚠️  图片获取失败: {str(e)}")
            return '/images/placeholder-cover.svg'

    def upload_to_r2_from_url(self, image_url, keywords, category_slug):
        """从URL下载图片并上传到R2"""
        try:
            import tempfile
            import hashlib

            response = requests.get(image_url, timeout=30, stream=True)
            if response.status_code != 200:
                print(f"    ✗ 下载失败: HTTP {response.status_code}")
                return None

            # 生成唯一文件名（内容hash + 时间戳，保证每篇不重复）
            content_hash = hashlib.md5(
                f"{keywords}_{category_slug}_{datetime.now().timestamp()}".encode()
            ).hexdigest()[:12]
            filename = f"{category_slug}_{content_hash}.jpg"
            r2_key = f"articles/{category_slug}/{filename}"

            with tempfile.NamedTemporaryFile(delete=False, suffix='.jpg') as temp_file:
                for chunk in response.iter_content(chunk_size=8192):
                    temp_file.write(chunk)
                temp_path = temp_file.name

            print(f"    ☁️  上传到R2: {r2_key}")
            r2_url = self.image_finder.upload_to_r2(temp_path, r2_key)

            try:
                os.remove(temp_path)
            except OSError:
                pass

            return r2_url

        except Exception as e:
            print(f"    ✗ 上传流程失败: {str(e)}")
            return None

    # ------------------------------------------------------------------
    # 保存与数据重建
    # ------------------------------------------------------------------

    def save_article_to_file(self, metadata, content):
        """保存文章为 Markdown 文件（frontmatter 格式与模板解析器对齐）"""
        try:
            category_dir = os.path.join(self.content_dir, metadata['category'])
            os.makedirs(category_dir, exist_ok=True)

            # 文件名日期与 frontmatter 一致（回填后的历史日期）
            date_str = metadata.get('date') or datetime.now().strftime('%Y-%m-%d')
            filename = f"{date_str}-{metadata['slug']}.md"
            filepath = os.path.join(category_dir, filename)

            front_matter = "---\n"
            for key, value in metadata.items():
                if value is None or value == '':
                    continue
                if isinstance(value, list):
                    front_matter += f'{key}: {json.dumps(value)}\n'
                elif isinstance(value, (int, float)):
                    front_matter += f'{key}: {value}\n'
                else:
                    # YAML 双引号字符串必须转义反斜杠与双引号（AI 摘要含引号时曾导致解析失败、文章被静默跳过）
                    escaped = str(value).replace('\\', '\\\\').replace('"', '\\"')
                    front_matter += f'{key}: "{escaped}"\n'
            front_matter += "---\n"

            with open(filepath, 'w', encoding='utf-8') as f:
                f.write(front_matter + '\n' + content)

            print(f"✓ 文章已保存: {os.path.relpath(filepath, REPO_ROOT)}")
            return True

        except Exception as e:
            print(f"✗ 保存文件失败: {str(e)}")
            return False

    def update_frontend_json(self):
        """调用模板的 scripts/build-data.mjs 重建 lib/articles-data.json"""
        try:
            print("🔄 正在重建文章数据 (scripts/build-data.mjs)...")
            import subprocess
            script_path = os.path.join(REPO_ROOT, 'scripts', 'build-data.mjs')
            result = subprocess.run(
                ['node', script_path],
                capture_output=True,
                text=True,
                timeout=120,
                cwd=REPO_ROOT
            )
            if result.returncode == 0:
                print(result.stdout)
                return True
            print(f"⚠️  重建失败: {result.stderr}")
            return False
        except Exception as e:
            print(f"⚠️  重建数据出错: {str(e)}")
            return False

    # ------------------------------------------------------------------
    # 主流程
    # ------------------------------------------------------------------

    def generate_for_category(self, category, num_articles=1):
        """为指定分类生成多篇文章"""
        print(f"\n{'=' * 70}")
        print(f"📁 处理分类: {category['name']} ({category['slug']})")
        print(f"{'=' * 70}")

        successful = 0

        for i in range(num_articles):
            print(f"\n📝 生成第 {i+1}/{num_articles} 篇文章...")

            base_keywords = category['keywords'][i % len(category['keywords'])]

            # 策略1：RSS采集 + AI改写（素材更真实）
            ai_result = self.generate_article_from_rss(category, base_keywords)

            # 策略2：AI直接生成（RSS 无素材时）
            if not ai_result:
                print(f"  ⚠️  RSS采集失败，使用AI直接生成模式... (关键词: {base_keywords})")
                ai_result = self.generate_article_with_ai(category, base_keywords)

            if not ai_result:
                print("✗ 所有策略都失败，跳过这篇文章")
                continue

            content = ai_result['content']
            image_search_keyword = ai_result['image_keyword']

            print("✓ AI内容生成完成")

            # 提取标题
            title = self.extract_title_from_content(content)

            # 生成元数据
            timestamp = datetime.now().strftime('%Y%m%d%H%M%S')
            slug = f"{category['slug']}-{timestamp}"

            # 生成摘要
            excerpt_lines = [line.strip() for line in content.split('\n') if line.strip() and not line.startswith('#')]
            excerpt = excerpt_lines[0] if excerpt_lines else "In-depth analysis and buying advice."
            if len(excerpt) > 150:
                excerpt = excerpt[:147] + '...'

            metadata = {
                'title': title,
                'slug': slug,
                'excerpt': excerpt,
                'category': category['slug'],
                'author': self.author,
                # 发布日期回填到过去 3-24 个月（时间线像长期运营站点）
                'date': self._backfill_date(),
                'tags': [category['slug'], 'review', 'comparison', 'buying-guide'],
                # 评分/价格：优先 AI 每篇独立生成值，环境变量兜底
                'rating': ai_result.get('rating') or (float(self.default_rating) if self.default_rating else None),
                'price': ai_result.get('price') or self.default_price,
            }

            # 查找唯一图片（使用AI生成的关键词）
            print(f"🖼️  正在搜索唯一图片... (关键词: {image_search_keyword})")
            image_url = self.find_unique_image(image_search_keyword, category['slug'])

            # 首搜失败（占位封面）→ 用分类通用关键词降级重搜，控制占位图出现率
            if not image_url or image_url == '/images/placeholder-cover.svg':
                fallback_kw = f"{self.industry} {category['name'].lower()}"
                print(f"  🔄 首搜无图，降级重搜... (关键词: {fallback_kw})")
                retry_url = self.find_unique_image(fallback_kw, category['slug'])
                if retry_url and retry_url != '/images/placeholder-cover.svg':
                    image_url = retry_url

            if image_url:
                metadata['featuredImage'] = image_url

            # 保存文件
            print("💾 正在保存文章...")
            if self.save_article_to_file(metadata, content):
                successful += 1

        print(f"\n✨ 分类 {category['name']} 完成！成功保存 {successful}/{num_articles} 篇文章")
        return successful

    def run_batch_generation(self, articles_per_category=1, categories=None):
        """运行批量生成流程"""
        if categories is None:
            categories = self.categories

        print("=" * 70)
        print("🚀 批量文章生成系统 (DeepSeek)")
        print("=" * 70)
        print(f"📊 计划生成: {len(categories)} 个分类 × {articles_per_category} 篇")
        print("=" * 70)
        sys.stdout.flush()

        total_successful = 0

        for idx, category in enumerate(categories):
            print(f"\n进度: {idx + 1}/{len(categories)}")
            sys.stdout.flush()
            total_successful += self.generate_for_category(category, articles_per_category)

        print("\n" + "=" * 70)
        print(f"🎉 批量生成完成！")
        print(f"📊 成功保存: {total_successful}/{len(categories) * articles_per_category} 篇文章")
        print("=" * 70)

        # 统一重建前端数据
        if total_successful > 0:
            print("\n🔄 正在重建前端JSON数据...")
            self.update_frontend_json()

        print(f"\n💡 提示：文章已保存到 {os.path.relpath(self.content_dir, REPO_ROOT)}")
        sys.stdout.flush()


def count_existing_articles(content_dir):
    """统计 content/articles/ 下的 Markdown 文章总数"""
    total = 0
    for _root, _dirs, files in os.walk(content_dir):
        total += sum(1 for f in files if f.endswith('.md'))
    return total


def decide_generation_plan(current_count):
    """
    阶段化内容策略（2026-12-15 用户定档：每周一次，每分类 1 篇；超 100 篇后月更）：

    阶段一 · 初始化（文章总数 < INIT_TARGET=100）：
        每次运行每分类生成 INIT_ARTICLES_PER_CATEGORY=1 篇（配合每周定时 → 5 篇/周/站）
    阶段二 · 保持（文章总数 >= 100）：
        进一步降频：每 4 周生成 1 篇（分类轮换）；非轮值周直接跳过（0 篇）

    站点渲染窗口：只加载最新 200 篇（以文章日期为准，scripts/build-data.mjs 控制）
    可用环境变量覆盖：INIT_TARGET(100) / INIT_ARTICLES_PER_CATEGORY(1) / MAINTAIN_WEEK_INTERVAL(4)
    """
    init_target = int(os.getenv('INIT_TARGET', '100') or 100)
    init_per_category = int(os.getenv('INIT_ARTICLES_PER_CATEGORY', '1') or 1)
    maintain_weeks = int(os.getenv('MAINTAIN_WEEK_INTERVAL', '4') or 4)

    if current_count < init_target:
        desc = (f"🚀 初始化模式: 每分类生成 {init_per_category} 篇"
                f"（当前 {current_count} 篇 < 目标 {init_target}，还差 {init_target - current_count} 篇）")
        return init_per_category, False, desc

    # 保持模式：按 ISO 周号轮空，每 maintain_weeks 周只生成 1 周
    iso_week = datetime.now().isocalendar()[1]
    if iso_week % maintain_weeks != 0:
        desc = (f"😴 保持模式轮空: 文章已达 {current_count} 篇（>= {init_target}），"
                f"每 {maintain_weeks} 周更新 1 篇，本周（ISO {iso_week}）不生成")
        return 0, True, desc

    desc = (f"🔄 保持模式: 生成 1 篇（分类轮换，每 {maintain_weeks} 周一次，"
            f"当前 {current_count} 篇）")
    return 1, True, desc


def pick_rotating_category(categories, content_dir):
    """分类轮换：取最新文章所属分类的下一个分类（无文章时取第一个）"""
    latest_key, latest_cat = None, None
    for root, _dirs, files in os.walk(content_dir):
        cat_slug = os.path.basename(root)
        for f in files:
            if f.endswith('.md'):
                key = (os.path.getmtime(os.path.join(root, f)), f)
                if latest_key is None or key > latest_key:
                    latest_key, latest_cat = key, cat_slug
    if latest_cat is None:
        return categories[0]
    slugs = [c['slug'] for c in categories]
    if latest_cat in slugs:
        return categories[(slugs.index(latest_cat) + 1) % len(slugs)]
    return categories[0]


def main():
    """主函数"""
    try:
        generator = BatchArticleSaver()

        # 阶段化策略：初始化（<100 篇，每分类 1 篇，每周 5 篇）→ 保持（>=100 篇，每 4 周 1 篇）
        current = count_existing_articles(generator.content_dir)
        print(f"📚 当前文章总数: {current}")
        per_category, rotate, plan = decide_generation_plan(current_count=current)
        print(plan)
        sys.stdout.flush()

        if per_category <= 0:
            print("✅ 本轮按计划跳过生成，退出")
            return

        if rotate:
            category = pick_rotating_category(generator.categories, generator.content_dir)
            print(f"🔁 轮换分类: {category['name']} ({category['slug']})")
            sys.stdout.flush()
            generator.run_batch_generation(articles_per_category=1, categories=[category])
        else:
            generator.run_batch_generation(articles_per_category=per_category)

    except KeyboardInterrupt:
        print("\n\n⚠️  生成过程被用户中断")
    except ValueError as e:
        print(f"\n\n✗ 配置错误: {str(e)}")
        sys.exit(1)
    except Exception as e:
        print(f"\n\n✗ 批量生成失败: {str(e)}")
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    main()

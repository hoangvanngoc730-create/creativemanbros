#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
补图脚本：featuredImage 为占位封面的文章 → 按标题关键词搜图 → 上传 R2 → 回写 frontmatter

用法（在站点目录执行，密钥读 backend/.env）:
  python backend/backfill_images.py
"""

import os
import sys
import re
import random
from dotenv import load_dotenv

if sys.platform == 'win32':
    import io
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', line_buffering=True)

BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.dirname(BACKEND_DIR)
load_dotenv(os.path.join(BACKEND_DIR, '.env'))
sys.path.insert(0, BACKEND_DIR)

from smart_image_finder import SmartImageFinder

PLACEHOLDER = '/images/placeholder-cover.svg'
ARTICLES_DIR = os.path.join(REPO_ROOT, 'content', 'articles')


def pick_stock_image(finder, category_slug, articles_dir=None):
    """库存图复用（不依赖图源 API，无限流）：扫本站文章的 R2 图，优先同分类，无则全站
    注：R2 桶为多站共享（key 无站前缀），故从本站 frontmatter 取图保证行业相关性"""
    urls = []
    base = articles_dir or ARTICLES_DIR
    for root, _dirs, files in os.walk(base):
        for name in files:
            if not name.endswith('.md'):
                continue
            try:
                with open(os.path.join(root, name), 'r', encoding='utf-8') as f:
                    head = f.read(3000)
            except OSError:
                continue
            m = re.search(r'^featuredImage:\s*"?((?:https?://|/)[^"\n]+)"?$', head, re.MULTILINE)
            if m and 'img.theweeklyfind' in m.group(1):
                urls.append((os.path.basename(root), m.group(1)))
    if not urls:
        return None
    same_cat = [u for c, u in urls if c == category_slug]
    pool = same_cat if same_cat else [u for _, u in urls]
    return random.choice(pool)


def main():
    finder = SmartImageFinder()
    fixed = 0

    for root, _dirs, files in os.walk(ARTICLES_DIR):
        for name in files:
            if not name.endswith('.md'):
                continue
            path = os.path.join(root, name)
            with open(path, 'r', encoding='utf-8') as f:
                raw = f.read()

            m = re.search(r'^featuredImage:\s*"?([^"\n]+)"?$', raw, re.MULTILINE)
            if m and PLACEHOLDER not in m.group(1):
                continue
            needs_insert = not m  # 无 featuredImage 字段：补图后插入行

            # 搜图关键词：标题前 6 个实词（去掉介词冠词）
            title_m = re.search(r'^title:\s*"?([^"\n]+)"?$', raw, re.MULTILINE)
            title = title_m.group(1) if title_m else 'product review'
            stop = {'the', 'a', 'an', 'of', 'for', 'to', 'in', 'on', 'and', 'vs', 'your', 'with', 'best', 'how'}
            words = [w for w in re.findall(r'[A-Za-z]+', title) if w.lower() not in stop][:6]
            keyword = ' '.join(words) if words else 'product review'

            category = os.path.basename(root)
            print(f"🖼️  [{category}] {name[:50]}... (关键词: {keyword})")
            url = finder.search_and_upload_first(keyword, f'articles/{category}') if hasattr(finder, 'search_and_upload_first') else None

            if not url:
                # 手动降级：搜索 + 取第一张上传；标题词搜不到时用分类通用词重搜
                imgs = []
                for kw in (keyword, f'{os.environ.get("BACKFILL_FALLBACK", "product review")} {category.replace("-", " ")}'):
                    images = finder.search_all_sources(kw, per_page=10) or []
                    imgs = [i for i in images if i.get('width', 0) >= 1000] or images
                    if imgs:
                        break
                if not imgs:
                    # 第三层兜底：R2 库存图复用（Unsplash 403 限流/无结果时）
                    stock = pick_stock_image(finder, category)
                    if stock:
                        url = stock
                        print(f"    ♻ 库存图复用: {stock.split('/')[-1]}")
                    if not url:
                        print(f"    ✗ 无图可补")
                        continue
                else:
                    import requests, tempfile, hashlib
                    from datetime import datetime
                    img = imgs[0]
                    resp = requests.get(img['urls']['regular'], timeout=30)
                    if resp.status_code != 200:
                        stock = pick_stock_image(finder, category)
                        if stock:
                            url = stock
                            print(f"    ♻ 库存图复用: {stock.split('/')[-1]}")
                        if not url:
                            print(f"    ✗ 下载失败 HTTP {resp.status_code}")
                            continue
                    else:
                        h = hashlib.md5(f"{keyword}_{datetime.now().timestamp()}".encode()).hexdigest()[:12]
                        key = f"articles/{category}/backfill_{h}.jpg"
                        with tempfile.NamedTemporaryFile(delete=False, suffix='.jpg') as tf:
                            tf.write(resp.content)
                            tmp = tf.name
                        url = finder.upload_to_r2(tmp, key)
                        try:
                            os.remove(tmp)
                        except OSError:
                            pass

            if url:
                if needs_insert:
                    # 无 featuredImage 字段：插入到 frontmatter 的 rating 行后（无 rating 则 tags 行后）
                    raw = re.sub(
                        r'^(rating:.*|tags:.*)$',
                        lambda mm: mm.group(0) + f'\nfeaturedImage: "{url}"',
                        raw, count=1, flags=re.MULTILINE)
                else:
                    raw = re.sub(
                        r'^(featuredImage:).*$',
                        lambda mm: f'{mm.group(1)} "{url}"',
                        raw, count=1, flags=re.MULTILINE)
                with open(path, 'w', encoding='utf-8') as f:
                    f.write(raw)
                fixed += 1
                print(f"    ✓ 已补图: {url}")

    print(f"\n✓ 补图完成: {fixed} 篇")


if __name__ == '__main__':
    main()

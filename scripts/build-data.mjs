/**
 * 构建数据脚本：content/articles 下所有 .md → lib/articles-data.json
 * 运行时机：npm run build / npm run dev 前自动执行，也可手动 npm run build:data
 * 渲染窗口：只输出最新 200 篇（以文章日期为准；置顶仅为窗口内展示排序，不豁免窗口）
 *
 * Markdown Front Matter 支持字段：
 *   title        文章标题（必填）
 *   slug         URL 标识（默认取文件名）
 *   excerpt      摘要（默认截取正文前 150 字符）
 *   category     分类 slug（必填，需与 config/site.config.ts 中的分类对应）
 *   author       作者
 *   date         发布日期 YYYY-MM-DD
 *   tags         标签数组
 *   featuredImage 封面图 URL（R2 / 图床 / 空=显示占位图）
 *   rating       评分 0-5（可选，卡片显示星级）
 *   price        价格字符串（可选，卡片显示价格）
 *   pinned       true 时置顶（首页轮播优先展示）
 */

import { readFile, writeFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';

const ROOT = path.resolve(process.cwd());
const ARTICLES_DIR = path.join(ROOT, 'content', 'articles');
const OUTPUT_FILE = path.join(ROOT, 'lib', 'articles-data.json');

async function collectMarkdownFiles(dir, base = '') {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (entry.name.startsWith('_') || entry.name.startsWith('.')) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectMarkdownFiles(full, path.join(base, entry.name))));
    } else if (entry.name.endsWith('.md')) {
      files.push({ full, base, name: entry.name });
    }
  }
  return files;
}

async function build() {
  const dirStat = await stat(ARTICLES_DIR).catch(() => null);
  if (!dirStat || !dirStat.isDirectory()) {
    console.error(`✗ 文章目录不存在: ${ARTICLES_DIR}`);
    process.exit(1);
  }

  const files = await collectMarkdownFiles(ARTICLES_DIR);
  const articles = [];

  for (const file of files) {
    try {
      const raw = await readFile(file.full, 'utf8');
      const { data: fm, content } = matter(raw);

      const slug = fm.slug || file.name.replace(/\.md$/, '');
      const categoryDir = path.basename(file.base) || path.basename(path.dirname(file.full));

      const article = {
        slug,
        title: fm.title || 'No Title',
        date: fm.date ? String(fm.date).slice(0, 10) : new Date().toISOString().slice(0, 10),
        category: fm.category || categoryDir,
        tags: Array.isArray(fm.tags) ? fm.tags.map(String) : [],
        author: fm.author || 'Editorial Team',
        featuredImage: typeof fm.featuredImage === 'string' ? fm.featuredImage : '',
        excerpt: fm.excerpt || content.replace(/[#*>`|\[\]#-]/g, ' ').trim().slice(0, 150) + '...',
        content: content.trim(),
        rating: typeof fm.rating === 'number' ? fm.rating : undefined,
        price: typeof fm.price === 'string' ? fm.price : undefined,
        pinned: fm.pinned === true,
      };

      articles.push(article);
    } catch (error) {
      console.error(`  ✗ 解析失败 ${file.name}: ${error.message}`);
    }
  }

  // 渲染窗口：站点只渲染加载最新 200 篇（以文章日期为准，超出部分不进数据/不生成页面）
  const RENDER_LIMIT = 200;
  articles.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const rendered = articles.slice(0, RENDER_LIMIT);
  if (articles.length > rendered.length) {
    console.log(`  渲染窗口: 共 ${articles.length} 篇，保留最新 ${rendered.length} 篇`);
  }

  // 窗口内展示排序：置顶文章优先，其余按日期倒序
  rendered.sort((a, b) => {
    const aPinned = a.pinned === true ? 1 : 0;
    const bPinned = b.pinned === true ? 1 : 0;
    if (aPinned !== bPinned) return bPinned - aPinned;
    return new Date(b.date).getTime() - new Date(a.date).getTime();
  });

  await writeFile(OUTPUT_FILE, JSON.stringify(rendered, null, 2), 'utf8');

  console.log(`✓ 构建完成：渲染 ${rendered.length} / 共 ${articles.length} 篇文章 → ${path.relative(ROOT, OUTPUT_FILE)}`);
  const categories = [...new Set(rendered.map((a) => a.category))];
  if (categories.length > 0) {
    console.log(`  分类: ${categories.join(', ')}`);
  }
}

build().catch((error) => {
  console.error('构建失败:', error);
  process.exit(1);
});

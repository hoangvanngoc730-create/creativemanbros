# Affiliate Site Template —— 联盟营销内容站模板

基于 Next.js 15 静态导出的英文内容站模板（评测/导购类）。**改一个配置文件 + 放 Markdown 文章 → 推送 GitHub → Cloudflare Pages 自动上线**。

- 技术栈：Next.js 15 (App Router) + React 18 + Tailwind CSS + gray-matter
- 数据流：`content/articles/**/*.md` → `scripts/build-data.mjs` → `lib/articles-data.json` → 页面渲染（构建期全量静态化）
- 部署形态：纯静态导出（`out/`），托管于 Cloudflare Pages，免费额度内可跑大量站点

### 站点规则（强制）

1. **每个网站的文章分类不少于 5 个** —— `new-site.mjs` 会校验 `--categories` 数量，少于 5 个直接报错
2. **Logo 统一采用 A–Z 黑白单线字标** —— 按 `--name` 首字母自动生成（`scripts/logo-letters.mjs`，全 26 母样例见 `public/logos/a.svg`–`z.svg`）；`logo.svg` 白贴黑字（页头/页脚），`favicon.svg` 黑贴白字（标签页）

---

## 一、快速开始（3 分钟）

```bash
# 1. 从模板创建新站（自动替换品牌/分类/域名/Logo 并 git init）
#    注意：分类至少 5 个（站点规则），少于 5 个会报错
node scripts/new-site.mjs ../my-new-site \
  --name "Pet Gear Lab" \
  --url https://petgearlab.com \
  --categories "dog-gear:Dog Gear,cat-gear:Cat Gear,grooming:Grooming,dog-food:Dog Food,training:Training"

# 2. 本地预览
cd ../my-new-site
npm install
npm run dev          # http://localhost:3000

# 3. 发布文章：在 content/articles/<分类slug>/ 下新建 .md 文件
#    （复制示例文章改 frontmatter 即可）

# 4. 构建验证
npm run build        # 产物在 out/，可直接拖到任意静态托管
```

## 二、建站必填清单（按优先级）

### P0 · 不填网站就不是"你的"（5 项）

| # | 位置 | 字段 | 说明 |
|---|------|------|------|
| 1 | `config/site.config.ts` | `name` | 网站名，驱动 Logo、页面标题、页脚、OG 分享卡 |
| 2 | `config/site.config.ts` | `description` | SEO 描述，约 150 字符英文 |
| 3 | `config/site.config.ts` | `url` | 线上域名（sitemap、canonical 用） |
| 4 | `config/site.config.ts` | `categories[]` | 分类数组：`name`（导航显示名）/ `slug`（目录名+URL）/ `icon`（emoji）/ `description`。文章 frontmatter 的 `category` 必须等于这里的 `slug` |
| 5 | `content/articles/<slug>/*.md` | 文章本身 | 见下方 Front Matter 模板 |

### P1 · 强烈建议（影响转化与合规）

| # | 位置 | 说明 |
|---|------|------|
| 6 | `config/homepage.config.ts` → `copy` | 首页各区文案（轮播副标题/分区标题/订阅区文案），换成你的行业话术 |
| 7 | `config/homepage.config.ts` → `categoryMapping` | 控制首页"推荐/指南"两个分区收录哪些分类（按 slug 子串匹配） |
| 8 | `app/about` `app/contact` `app/privacy` `app/terms` | About 已含联盟佣金披露段；Contact 表单需接真实后端或换成邮件地址 |
| 9 | 文章内联盟链接 | 文中 `[Check current price](https://...)` 处替换为你的 affiliate link |
| 10 | `public/og-image.png` | 1200×630 社交分享图（缺失时分享卡无图） |

### P2 · 上线后优化

| # | 位置 | 说明 |
|---|------|------|
| 11 | `public/manifest.json` | `name`/`short_name`（new-site 脚本会自动生成） |
| 12 | `app/layout.tsx` → `verification` | Google/Search Console 站长验证码 |
| 13 | `public/icon-192.png` `icon-512.png` `favicon.svg` | 站点图标（favicon.io 可生成） |
| 14 | `tailwind.config.ts` → `brand` 色板 | 品牌色（primary 蓝 / secondary 绿 / accent 青） |
| 15 | Cloudflare Web Analytics | CF 控制台开启即可，无需改代码 |

### 文章 Front Matter 模板

```yaml
---
title: "SEO Friendly Title With Product Name And Year"
slug: "unique-article-slug"          # 默认取文件名
excerpt: "150-200 character summary for cards and meta description"
category: "reviews"                  # 必须匹配 site.config.ts 中的 slug
author: "Editorial Team"
date: "2026-01-20"
tags: ["review", "keyword", "buying-guide"]
featuredImage: "https://pub-xxxx.r2.dev/articles/xxx.jpg"   # 空 = 占位图
rating: 4.7                          # 可选：卡片星级
price: "$299"                        # 可选：卡片价格
pinned: true                         # 可选：置顶上首页轮播
---
```

正文为标准 Markdown，支持 GFM 表格、任务列表等。文件命名：`YYYY-MM-DD-slug.md`。

## 三、GitHub + Cloudflare 自动化部署

### 架构（标准模式：Cloudflare Pages Git 集成）

```
本地/AI 写文章 → git push main → GitHub 仓库
                                    → Cloudflare Pages（Git 集成，CF 自动 npm run build → out/）
                                    → *.pages.dev + 自定义域名（launch-site.mjs 自动创建绑定）
```

> 部署模式已定案为 **Git 集成**（CF 自动构建）。~~GitHub Actions + wrangler 直传~~ 模式已移除
>（`deploy.yml` 已删除）：Git 集成项目无法用 wrangler 直传（互斥），且该模式要求仓库配 CF 密钥、
> 必须在首次 push 前配好（后补的 Secret 在已触发的 workflow 运行中为空值，报误导性错误）。
> **Git 集成模式下仓库无需任何 CF Secret**——仓库 Secrets 只服务 AI 发文。

### 部署（全自动，无参数）

`launch-site.mjs` 创建 Pages 项目时已绑定 GitHub 仓库与构建配置（build command `npm run build`、输出目录 `out`、production branch `main`）。此后：

```
git push main → CF 自动构建 → 1-2 分钟后线上生效（https://<项目名>.pages.dev 及自定义域名）
```

手动重新部署：CF 控制台项目页 → Create deployment，或 API：
`POST /accounts/{CF_ACCOUNT_ID}/pages/projects/{项目名}/deployments {"branch":"main"}`

### AI 自动发文（每日定时，可选开启）

内置 DeepSeek 驱动的内容自动化（`backend/`），配好 Secrets 后每天自动产文上线：

```
每日 8:00（北京时间）触发 daily-articles.yml
  → DeepSeek 生成文章（RSS素材改写 / 直接生成，策略自动降级）
  → Unsplash/Pexels/Pixabay 搜图 → 上传 Cloudflare R2
  → 写入 content/articles/ → 重建 articles-data.json
  → git push main → CF 自动构建 → 1-2 分钟后线上生效
```

**阶段化内容策略**（自动切换，无需配置）：
- 初始化阶段（< 200 篇）：每次运行每分类生成 4 篇，配合每日定时快速铺满基础内容
- 保持阶段（≥ 200 篇）：**每天只更新 1 篇文章**，每次只更新 1 个分类（分类轮换：按最新文章所属分类取下一个）
- 渲染窗口：站点只渲染加载**最新 200 篇**（以文章日期为准，`scripts/build-data.mjs` 控制，超出部分不生成页面）
- 手动触发（Run workflow）与定时行为相同
- 阈值/篇数可用环境变量调整：`INIT_TARGET` / `INIT_ARTICLES_PER_CATEGORY`

**本地手动生成（测试）：**

```bash
cd backend
cp .env.example .env        # 填入 DEEPSEEK_API_KEY 等
pip install -r requirements.txt
python batch_generate_and_save.py
```

**分类与选题**：`backend/categories.json`（slug 需与 site.config.ts 一致，keywords 是选题关键词池，建站脚本 new-site.mjs 会按分类名自动生成默认值，可精修）

**署名等**：`SITE_AUTHOR`（.env 或仓库 Variable）

容错设计：R2 未配 → 直接引用图源 URL；图源全未配 → 无图模式（占位图）；RSS 失败 → DeepSeek 直接生成。

### 批量建站工作流

```bash
# 1. 从模板创建新站（自动替换品牌/分类/选题，git init）
node scripts/new-site.mjs d:/sites/site-b --name "Site B" --url https://siteb.com --categories "..."
cd d:/sites/site-b && npm install

# 2. 创建 GitHub 仓库并推送（需要 gh CLI，或网页建仓库后手动 push）
gh repo create site-b --private --source=. --push

# 3. API 一键配置仓库 Secrets/Variables（替代网页手动填写）
#    共享密钥放在模板目录的 secrets.local.env（参考 secrets.local.env.example，已 gitignore）
cd ../affiliate-site-template && npm install
node scripts/configure-repo.mjs <用户名>/site-b \
  --project site-b --site-url https://siteb.com \
  --bucket site-b-images --public-url https://img.siteb.com

# 4.（可选）域名上线编排：Spaceship 买域名 → CF DNS → Pages 关联 GitHub → 绑域名
node scripts/launch-site.mjs siteb.com --repo <用户名>/site-b [--auto-renew]
#    前置（一次性）：Spaceship API 密钥 + 账户联系人；CF Pages GitHub App 已安装授权
#    效果：git push main → CF 自动构建部署 → https://siteb.com 上线
```

`configure-repo.mjs` 说明：走 GitHub REST API 写入 Secrets（libsodium 加密）与 Variables，需 Classic PAT（repo 权限）写在 secrets.local.env 的 `GITHUB_TOKEN` 或环境变量中；`--dry-run` 可先预览。

`launch-site.mjs` 说明：Spaceship + Cloudflare REST API 编排（详见脚本头注释）。密钥：`SPACESHIP_API_KEY/SECRET` + `CF_API_TOKEN`（Zone:Edit + DNS:Edit + Pages:Edit）+ `CF_ACCOUNT_ID`，写在 secrets.local.env。注意用 Git 集成模式后，仓库无需再配 CF 部署相关 Secret（CF 自动拉取构建），仅需配 AI 发文/配图相关密钥；`--dry-run` 可先预览。

## 四、游戏模块（/reviews，可选保留）

`/reviews` 路由访问即**随机直接跳入一款小游戏**（无大厅页，即开即玩），用于提升用户停留时长（session duration / dwell time 信号）。共 8 款：6 款原站自带单文件游戏 + 2 款开源集成游戏，界面全英文、纯静态零构建、手机与 PC 双端可玩：

| 游戏 | 位置 | 许可证 | 类型 |
|------|------|--------|------|
| Flappy Bird | `public/reviews/flappy-bird.html` | 原站自带 | 一键飞行 |
| Pinball | `public/reviews/pinball.html` | 原站自带 | 弹弓弹球 |
| Runner | `public/reviews/runner.html` | 原站自带 | 一键跑酷 |
| Speed Tap | `public/reviews/speed-tap.html` | 原站自带 | 点击反应 |
| Survive | `public/reviews/survive.html` | 原站自带 | 生存躲避 |
| Tile Master | `public/reviews/tile-master.html` | 原站自带 | 三消麻将 |
| 2048 | `public/reviews/2048/` | MIT | 滑块数字合并 |
| Tower Blocks | `public/reviews/tower-game/` | MIT | 一键落块（原微信游戏，界面已英文化） |

合规说明：2 款开源游戏目录内保留了原项目 LICENSE 文件；已移除原项目的 Google Analytics 埋点、微信分享组件与 README 演示图。总体积约 2.4MB。

- **游戏间切换（提升访问深度）**：每个游戏页面右上角自动渲染 "🎲 NEXT GAME" 按钮（`game-nav.js`），点击跳到另一个游戏，优先本会话未玩过的（sessionStorage 摸奖袋），形成游戏间跳转闭环
- 增删游戏（唯一登记处）：`public/reviews/games.json` 加一条 `{path, name}` → `/reviews` 随机入口与 NEXT GAME 按钮即自动生效；新游戏 HTML 需在 `</body>` 前引入 `<script src="/reviews/game-nav.js" defer></script>`
- 想换为大厅式入口：将 page.tsx 改为卡片列表页，链接指向各游戏即可
- 不需要游戏模块：删除 `public/reviews/`、`app/reviews/`，并移除 sitemap 中的 `/reviews` 条目

## 五、目录结构

```
├── config/site.config.ts          # ★ 网站身份：名称/域名/分类
├── config/homepage.config.ts      # ★ 首页文案与分区行为
├── content/articles/<slug>/       # ★ Markdown 文章源（唯一内容入口）
├── scripts/build-data.mjs         # md → lib/articles-data.json
├── scripts/new-site.mjs           # 一键从模板创建新站（含 categories.json）
├── backend/                       # AI 内容自动化（DeepSeek + 图源 + R2）
│   ├── batch_generate_and_save.py # ★ 批量生成入口
│   ├── smart_image_finder.py      # 图源搜索 + R2 上传
│   ├── categories.json            # ★ 分类与选题关键词
│   ├── requirements.txt           # Python 依赖
│   └── .env.example               # 配置模板（复制为 .env）
├── lib/                           # 数据加载与首页分组逻辑（勿动）
├── app/                           # 页面路由（layout/首页/文章/分类/about/contact/privacy/terms/reviews/sitemap/robots）
├── components/                    # Header/Footer/卡片/轮播/订阅等 UI
├── public/                        # 静态资源（图标/manifest/_headers/_redirects/游戏）
├── .github/workflows/daily-articles.yml # 每日 AI 自动发文（部署由 CF Git 集成承担）
└── next.config.ts                 # 静态导出配置（output: 'export'）
```

## 六、常用命令

| 命令 | 作用 |
|------|------|
| `npm run dev` | 本地开发（自动先构建文章数据） |
| `npm run build` | 全量静态构建 → `out/` |
| `npm run build:data` | 仅重新生成 `lib/articles-data.json` |
| `node scripts/new-site.mjs ...` | 从模板创建新站 |
| `npm run configure-repo -- <用户/仓> ...` | API 一键配置仓库 Secrets/Variables |
| `npm run launch-site -- <域名> --repo <用户/仓>` | 域名购买 + CF DNS + Pages Git 关联 + 绑域名 |

## 七、注意事项

- 文章 `category` 值必须与 `site.config.ts` 的分类 `slug` 一致，否则分类页为空
- `lib/articles-data.json` 为构建产物，勿手工编辑；新增文章后 `npm run build:data` 或直接 `npm run build`
- 静态导出不支持运行时图片优化，封面图建议走 R2/图床 CDN（`featuredImage` 填完整 URL）
- 佣金合规：About/Privacy 中的联盟披露段落保留，Amazon 联盟需在 Privacy 中列出 amazon.com 等域名

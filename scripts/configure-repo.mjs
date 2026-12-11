/**
 * 一键配置 GitHub 仓库的 Actions Secrets / Variables
 * 替代手动到 Settings → Secrets and variables → Actions 页面逐个填写
 *
 * 部署说明：标准部署走 Cloudflare Pages Git 集成（launch-site.mjs 创建，CF 自动构建），
 * 仓库无需任何 CF 密钥；本脚本推送的 Secrets 仅服务 AI 发文（daily-articles.yml）
 *
 * 用法：
 *   node scripts/configure-repo.mjs <owner/repo> [选项]
 *
 * 选项：
 *   --env-file <path>   共享密钥文件（默认 secrets.local.env，格式 KEY=VALUE，已被 gitignore）
 *   --token <PAT>       GitHub Token（也可用环境变量 GITHUB_TOKEN）
 *   --project <name>    Pages 项目名（Variable CF_PAGES_PROJECT，可选）
 *   --site-url <url>    线上域名（Variable SITE_URL，可选）
 *   --author <name>     文章署名（Variable SITE_AUTHOR，可选）
 *   --bucket <name>     本站 R2 桶名（Secret R2_BUCKET_NAME，覆盖 env 文件）
 *   --public-url <url>  本站图片域名（Secret R2_PUBLIC_URL，覆盖 env 文件）
 *   --dry-run           只打印将要配置的内容，不调用 API
 *
 * Token 要求：Classic PAT 勾选 repo 权限（私有仓库必须）；
 *             或 Fine-grained PAT 授予目标仓库 Secrets + Variables 读写权限
 *
 * 原理：
 *   Secrets  → GET /repos/{repo}/actions/secrets/public-key 拿仓库公钥
 *             → libsodium crypto_box_seal 加密
 *             → PUT /repos/{repo}/actions/secrets/{name}
 *   Variables→ PUT /repos/{repo}/actions/variables/{name}（明文，直接创建/更新）
 */

import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';

// libsodium-wrappers 的 ESM 入口有打包缺陷，走 CJS 加载
const require = createRequire(import.meta.url);
const sodium = require('libsodium-wrappers');

// ---------- 参数解析 ----------
const argv = process.argv.slice(2);
const args = { _: [] };
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--env-file') args.envFile = argv[++i];
  else if (a === '--token') args.token = argv[++i];
  else if (a === '--project') args.project = argv[++i];
  else if (a === '--site-url') args.siteUrl = argv[++i];
  else if (a === '--author') args.author = argv[++i];
  else if (a === '--bucket') args.bucket = argv[++i];
  else if (a === '--public-url') args.publicUrl = argv[++i];
  else if (a === '--dry-run') args.dryRun = true;
  else args._.push(a);
}

const repo = args._[0];
if (!repo || !repo.includes('/')) {
  console.log('用法: node scripts/configure-repo.mjs <owner/repo> [--project X] [--site-url https://...] [--bucket X] [--public-url https://...] [--env-file secrets.local.env] [--token ghp_xxx] [--dry-run]');
  process.exit(0);
}

// ---------- 读取共享密钥文件 ----------
const envFile = path.resolve(process.cwd(), args.envFile || 'secrets.local.env');
let fileValues = {};
try {
  const raw = await readFile(envFile, 'utf8');
  for (const line of raw.split('\n')) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !line.trim().startsWith('#')) {
      fileValues[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
} catch {
  console.log(`ℹ️ 未找到密钥文件 ${envFile}，仅使用命令行参数`);
}

// ---------- 汇总要配置的值 ----------
const token = args.token || process.env.GITHUB_TOKEN || fileValues.GITHUB_TOKEN;

const secrets = {
  DEEPSEEK_API_KEY: fileValues.DEEPSEEK_API_KEY,
  UNSPLASH_ACCESS_KEY: fileValues.UNSPLASH_ACCESS_KEY,
  PEXELS_API_KEY: fileValues.PEXELS_API_KEY,
  PIXABAY_API_KEY: fileValues.PIXABAY_API_KEY,
  R2_ACCOUNT_ID: fileValues.R2_ACCOUNT_ID,
  R2_ACCESS_KEY_ID: fileValues.R2_ACCESS_KEY_ID,
  R2_SECRET_ACCESS_KEY: fileValues.R2_SECRET_ACCESS_KEY,
  R2_BUCKET_NAME: args.bucket || fileValues.R2_BUCKET_NAME,
  R2_PUBLIC_URL: args.publicUrl || fileValues.R2_PUBLIC_URL,
  // Resend（发文邮件报告，可选：RESEND_API_KEY + RESEND_NOTIFY_EMAIL 都配置才启用）
  RESEND_API_KEY: fileValues.RESEND_API_KEY,
  RESEND_NOTIFY_EMAIL: fileValues.RESEND_NOTIFY_EMAIL,
  RESEND_FROM: fileValues.RESEND_FROM,
};

const variables = {};
if (args.project) variables.CF_PAGES_PROJECT = args.project;
if (args.siteUrl) variables.SITE_URL = args.siteUrl;
if (args.author) variables.SITE_AUTHOR = args.author;

// 过滤空值（没配置的可选项跳过，如 PEXELS_API_KEY）
const secretsToSet = Object.fromEntries(Object.entries(secrets).filter(([, v]) => v));

const required = ['DEEPSEEK_API_KEY'];
const missing = required.filter((k) => !secretsToSet[k]);

// ---------- dry-run 模式 ----------
if (args.dryRun) {
  console.log(`=== DRY RUN: ${repo} ===`);
  console.log('Secrets（' + Object.keys(secretsToSet).length + ' 项）:');
  for (const [k, v] of Object.entries(secretsToSet)) {
    console.log(`  ${k} = ${v ? v.slice(0, 6) + '...' + v.slice(-4) + ' (' + v.length + '字符)' : '(空)'}`);
  }
  console.log('Variables:');
  for (const [k, v] of Object.entries(variables)) console.log(`  ${k} = ${v}`);
  if (missing.length) console.log('⚠️ 缺少必填: ' + missing.join(', '));
  process.exit(0);
}

// ---------- 真实执行 ----------
if (missing.length) {
  console.error(`✗ 缺少必填 Secret: ${missing.join(', ')} —— 请在 ${envFile} 中补齐`);
  process.exit(1);
}
if (!token) {
  console.error('✗ 缺少 GitHub Token —— 用 --token 传入或设置 GITHUB_TOKEN 环境变量（Classic PAT 勾选 repo 权限）');
  process.exit(1);
}

const API = 'https://api.github.com';
const headers = {
  'Authorization': `Bearer ${token}`,
  'Accept': 'application/vnd.github+json',
  'Content-Type': 'application/json',
  'User-Agent': 'site-template-configurer',
};

async function api(method, url, body) {
  const res = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`${method} ${url} → HTTP ${res.status}: ${text.slice(0, 200)}`);
  }
  // 204 No Content 等
  if (res.status === 204) return null;
  return res.json().catch(() => null);
}

async function main() {
  console.log(`🚀 配置仓库: ${repo}`);

  // 1. 获取仓库公钥（用于加密 Secrets）
  console.log('  获取仓库公钥...');
  const keyInfo = await api('GET', `${API}/repos/${repo}/actions/secrets/public-key`);
  const keyId = keyInfo.key_id;
  const publicKey = keyInfo.key;

  await sodium.ready;
  const publicKeyBytes = sodium.from_base64(publicKey, sodium.base64_variants.ORIGINAL);

  // 2. 写入 Secrets（libsodium sealed box 加密）
  let ok = 0, fail = 0;
  for (const [name, value] of Object.entries(secretsToSet)) {
    try {
      const encrypted = sodium.crypto_box_seal(value, publicKeyBytes);
      const b64 = sodium.to_base64(encrypted, sodium.base64_variants.ORIGINAL);
      await api('PUT', `${API}/repos/${repo}/actions/secrets/${name}`, {
        encrypted_value: b64,
        key_id: keyId,
      });
      ok++;
      console.log(`  ✓ Secret ${name}`);
    } catch (e) {
      fail++;
      console.error(`  ✗ Secret ${name}: ${e.message}`);
    }
  }

  // 3. 写入 Variables（明文）
  for (const [name, value] of Object.entries(variables)) {
    try {
      await api('PUT', `${API}/repos/${repo}/actions/variables/${name}`, { value });
      console.log(`  ✓ Variable ${name}`);
    } catch (e) {
      // PUT 失败时尝试 POST 创建
      try {
        await api('POST', `${API}/repos/${repo}/actions/variables`, { name, value });
        console.log(`  ✓ Variable ${name}`);
      } catch (e2) {
        fail++;
        console.error(`  ✗ Variable ${name}: ${e2.message}`);
      }
    }
  }

  console.log(`\n${fail === 0 ? '🎉' : '⚠️'} 完成: ${ok}/${Object.keys(secretsToSet).length} Secrets + ${Object.keys(variables).length} Variables${fail ? `，${fail} 项失败` : ''}`);
  console.log(`💡 下一步: git push main 即可触发首次部署`);
  if (fail > 0) process.exit(1);
}

main().catch((e) => {
  console.error(`✗ 配置失败: ${e.message}`);
  process.exit(1);
});

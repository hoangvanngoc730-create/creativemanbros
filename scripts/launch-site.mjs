/**
 * 一条命令完成：买域名 → 接入 Cloudflare DNS → 创建 Pages 项目关联 GitHub → 绑定自定义域名
 *
 * 流程（Spaceship + Cloudflare REST API）：
 *   1. Spaceship: 查询域名状态（已持有则跳过购买，可注册则购买，他人持有则报错）
 *   2. Cloudflare: 创建 Zone（如不存在），获取分配的 Nameservers
 *   3. Spaceship: 将域名 NS 切到 Cloudflare（已切换则跳过）
 *   4. Cloudflare: 创建 Pages 项目（Git 关联，自动构建：npm run build → out/）
 *   5. Cloudflare: 绑定自定义域名到 Pages 项目，并创建 CNAME 记录（proxied）
 *
 * 用法：
 *   node scripts/launch-site.mjs <域名> --repo <owner/repo> [选项]
 *
 *   --repo <owner/repo>   必填，GitHub 仓库（需已推送代码）
 *   --project <name>      Pages 项目名，默认取域名去 TLD（如 mysite.com → mysite）
 *   --years <n>           注册年限，默认 1
 *   --auto-renew          开启域名自动续费（默认关闭）
 *   --contact-id <id>     Spaceship 联系人 ID（默认自动取账户第一个联系人）
 *   --skip-register       域名已持有时跳过购买流程
 *   --env-file <path>     密钥文件，默认 ../secrets.local.env（相对脚本）或 cwd 的 secrets.local.env
 *   --dry-run             只打印执行计划，不调用 API
 *
 * 所需密钥（env 文件或环境变量）：
 *   SPACESHIP_API_KEY / SPACESHIP_API_SECRET   （spaceship.com → API Manager；需 domains:read/write/billing 权限）
 *   CF_API_TOKEN                                （Cloudflare API Token；需 Zone:Edit + DNS:Edit + Cloudflare Pages:Edit）
 *   CF_ACCOUNT_ID                               （32 位账户 ID）
 *
 * 前置条件（一次性手工操作）：
 *   - Spaceship 账户有付款方式；账户里至少有一个联系人（或用 --contact-id 指定）
 *   - Cloudflare 账户安装了 Pages GitHub App 并授权目标仓库
 *     （首次到 dash.cloudflare.com → Workers & Pages → 连接任意 GitHub 仓库完成安装授权）
 *   - GitHub 仓库已存在且推送到 main
 */

import { readFile } from 'node:fs/promises';
import path from 'node:path';

// ---------- 参数解析 ----------
const argv = process.argv.slice(2);
const args = { _: [] };
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--repo') args.repo = argv[++i];
  else if (a === '--project') args.project = argv[++i];
  else if (a === '--years') args.years = argv[++i];
  else if (a === '--auto-renew') args.autoRenew = true;
  else if (a === '--contact-id') args.contactId = argv[++i];
  else if (a === '--skip-register') args.skipRegister = true;
  else if (a === '--env-file') args.envFile = argv[++i];
  else if (a === '--dry-run') args.dryRun = true;
  else args._.push(a);
}

const domain = args._[0];
if (!domain || !domain.includes('.')) {
  console.log('用法: node scripts/launch-site.mjs <域名> --repo <owner/repo> [--project X] [--years 1] [--auto-renew] [--contact-id X] [--dry-run]');
  process.exit(0);
}
if (!args.repo && !args.dryRun) {
  console.error('✗ 必须指定 --repo <owner/repo>（GitHub 仓库）');
  process.exit(1);
}
if (args.repo && !args.repo.includes('/')) {
  console.error('✗ --repo 格式应为 owner/repo');
  process.exit(1);
}

const [repoOwner, repoName] = args.repo ? args.repo.split('/') : ['OWNER', 'REPO'];
const projectName = args.project || domain.split('.')[0].replace(/[^a-z0-9-]/gi, '-').toLowerCase();
const years = parseInt(args.years || '1', 10);

// ---------- 读取密钥 ----------
const defaultEnv = path.resolve(process.cwd(), 'secrets.local.env');
const fallbackEnv = path.resolve(path.dirname(import.meta.url), '..', '..', 'secrets.local.env');
const envFile = args.envFile ? path.resolve(args.envFile) : (await fileExists(defaultEnv) ? defaultEnv : fallbackEnv);

async function fileExists(p) { try { await readFile(p); return true; } catch { return false; } }

const env = {};
if (await fileExists(envFile)) {
  for (const line of (await readFile(envFile, 'utf8')).split('\n')) {
    const m = line.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !line.trim().startsWith('#')) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const SPACESHIP_KEY = env.SPACESHIP_API_KEY || process.env.SPACESHIP_API_KEY;
const SPACESHIP_SECRET = env.SPACESHIP_API_SECRET || process.env.SPACESHIP_API_SECRET;
const CF_TOKEN = env.CF_API_TOKEN || process.env.CF_API_TOKEN;
const CF_ACCOUNT = env.CF_ACCOUNT_ID || process.env.CF_ACCOUNT_ID;
// Resend（Pages Functions 邮件服务，functions/api/* 运行时读取）
// 发件人按用户规则 = info@站点域名；可用 process.env.RESEND_FROM 显式覆盖
const RESEND_ENV = {
  RESEND_API_KEY: env.RESEND_API_KEY || process.env.RESEND_API_KEY || '',
  RESEND_FROM: process.env.RESEND_FROM || '',
  RESEND_NOTIFY_EMAIL: env.RESEND_NOTIFY_EMAIL || process.env.RESEND_NOTIFY_EMAIL || '',
};

function resendEnvVars(siteDomain) {
  const vars = {};
  for (const [k, v] of Object.entries(RESEND_ENV)) {
    if (v) vars[k] = { type: k === 'RESEND_API_KEY' ? 'secret_value' : 'plain_text', value: v };
  }
  // 站点发件人：info@{域名}（用户规则 2026-12-11）
  if (siteDomain && !vars.RESEND_FROM) {
    vars.RESEND_FROM = { type: 'plain_text', value: `info@${siteDomain}` };
  }
  return vars;
}

// ---------- HTTP 封装 ----------
const SPACESHIP_API = 'https://spaceship.dev/api';
const CF_API = 'https://api.cloudflare.com/client/v4';

async function spaceship(method, url, body, opts = {}) {
  const res = await fetch(`${SPACESHIP_API}${url}`, {
    method,
    headers: {
      'X-Api-Key': SPACESHIP_KEY,
      'X-Api-Secret': SPACESHIP_SECRET,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  // 保留异步操作头
  const asyncOpId = res.headers.get('spaceship-async-operationid');
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch {}
  if (!res.ok && !opts.tolerant) {
    throw new Error(`Spaceship ${method} ${url} → HTTP ${res.status}: ${text.slice(0, 200)}`);
  }
  return { status: res.status, ok: res.ok, json, asyncOpId };
}

async function cf(method, url, body, opts = {}) {
  const res = await fetch(`${CF_API}${url}`, {
    method,
    headers: {
      'Authorization': `Bearer ${CF_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => null);
  if (!res.ok && !opts.tolerant) {
    const msg = json && json.errors ? JSON.stringify(json.errors) : res.status;
    throw new Error(`Cloudflare ${method} ${url} → ${msg}`);
  }
  return { status: res.status, ok: res.ok, json };
}

// ---------- 执行计划（dry-run 输出） ----------
console.log('========================================================');
console.log(`🚀 域名上线编排: ${domain}`);
console.log(`   GitHub 仓库: ${repoOwner}/${repoName}`);
console.log(`   Pages 项目: ${projectName}（Git 关联，npm run build → out/）`);
console.log(`   注册年限: ${years} 年${args.autoRenew ? '（自动续费）' : ''}`);
console.log(`   密钥文件: ${await fileExists(envFile) ? envFile : '(未找到，将报错)'}`);
console.log('========================================================');

if (args.dryRun) {
  console.log(`\n将执行步骤：
  1. Spaceship 查询 ${domain}（已持有→跳过 / 可注册→购买 / 他人持有→中止）
  2. Cloudflare 创建 Zone ${domain} → 获取分配 NS
  3. Spaceship 将 ${domain} 的 NS 切到 Cloudflare
  4. Cloudflare 创建 Pages 项目 ${projectName}，源：${repoOwner}/${repoName}（production branch: main）
  5. 绑定 ${domain} 到 Pages 项目 + 创建 CNAME → ${projectName}.pages.dev（proxied）
配置检查: Spaceship密钥=${SPACESHIP_KEY ? '✓' : '✗'} CF令牌=${CF_TOKEN ? '✓' : '✗'} CF账户=${CF_ACCOUNT ? '✓' : '✗'}`);
  process.exit(0);
}

for (const [name, v] of [['SPACESHIP_API_KEY', SPACESHIP_KEY], ['SPACESHIP_API_SECRET', SPACESHIP_SECRET], ['CF_API_TOKEN', CF_TOKEN], ['CF_ACCOUNT_ID', CF_ACCOUNT]]) {
  if (!v) { console.error(`✗ 缺少 ${name} —— 请在 ${envFile} 中配置`); process.exit(1); }
}

// ---------- 步骤 1：域名状态 ----------
console.log(`\n[1/5] 检查域名 ${domain} ...`);
let owned = false;
let availability = null;

const infoRes = await spaceship('GET', `/v1/domains/${domain}`, null, { tolerant: true });
if (infoRes.status === 200) {
  owned = true;
  console.log(`  ✓ 域名已在账户中（到期: ${infoRes.json.expirationDate || '未知'}），跳过购买`);
} else {
  const availRes = await spaceship('GET', `/v1/domains/${domain}/available`, null, { tolerant: true });
  availability = availRes.json;
  const result = availRes.json && (availRes.json.result || availRes.json.status || availRes.json.availability);
  console.log(`  ℹ️ 可注册性: ${JSON.stringify(availRes.json).slice(0, 150)}`);

  if (result === 'available') {
    if (args.skipRegister) {
      console.error('  ✗ 域名未购买且指定了 --skip-register，中止');
      process.exit(1);
    }
    // 注册
    let contactId = args.contactId;
    if (!contactId) {
      const contactsRes = await spaceship('GET', '/v1/contacts', null, { tolerant: true });
      const contacts = contactsRes.json && (contactsRes.json.items || contactsRes.json);
      if (Array.isArray(contacts) && contacts.length > 0) {
        contactId = (contacts[0].id || contacts[0].contactId || contacts[0]);
        console.log(`  ℹ️ 使用账户联系人: ${contactId}`);
      }
    }
    if (!contactId) {
      console.error('  ✗ 未找到 Spaceship 联系人 —— 请先在 spaceship.com 管理页添加联系人，或用 --contact-id 传入');
      process.exit(1);
    }

    console.log(`  💳 注册中（${years} 年${args.autoRenew ? '，自动续费' : ''}）...`);
    const regRes = await spaceship('POST', `/v1/domains/${domain}`, {
      autoRenew: args.autoRenew === true,
      years,
      privacyProtection: { level: 'high', userConsent: true },
      contacts: { registrant: contactId, admin: contactId, tech: contactId, billing: contactId },
    });
    if (regRes.asyncOpId) {
      console.log(`  ⏳ 异步操作: ${regRes.asyncOpId}，等待完成...`);
      await pollSpaceshipOp(regRes.asyncOpId);
      owned = true;
    } else if (regRes.status === 202 || regRes.status === 200) {
      owned = true;
    } else {
      console.error(`  ✗ 注册失败: HTTP ${regRes.status} ${JSON.stringify(regRes.json).slice(0, 200)}`);
      process.exit(1);
    }
    console.log('  ✓ 注册完成');
  } else if (result === 'taken' || result === 'reserved') {
    console.error(`  ✗ 域名被他人持有或保留（${result}），中止。换一个域名试试`);
    process.exit(1);
  } else {
    // 兜底：当作可尝试注册处理由用户确认
    console.error(`  ⚠️ 无法确认域名状态，请手动在 spaceship.com 核实后重试`);
    process.exit(1);
  }
}

// ---------- 步骤 2：Cloudflare Zone ----------
console.log(`\n[2/5] Cloudflare Zone ${domain} ...`);
let zoneId, zoneNS = null;
const zoneLookup = await cf('GET', `/zones?name=${domain}`, null, { tolerant: true });
if (zoneLookup.json && zoneLookup.json.result && zoneLookup.json.result.length > 0) {
  zoneId = zoneLookup.json.result[0].id;
  zoneNS = zoneLookup.json.result[0].name_servers;
  console.log(`  ✓ Zone 已存在（状态: ${zoneLookup.json.result[0].status}），NS: ${zoneNS.join(', ')}`);
} else {
  const zoneRes = await cf('POST', '/zones', {
    name: domain,
    account: { id: CF_ACCOUNT },
    type: 'full',
  });
  zoneId = zoneRes.json.result.id;
  zoneNS = zoneRes.json.result.name_servers;
  console.log(`  ✓ Zone 已创建（等待 NS 生效），分配 NS: ${zoneNS.join(', ')}`);
}

// ---------- 步骤 3：Spaceship NS 切换 ----------
console.log(`\n[3/5] 切换 ${domain} 的 NS 到 Cloudflare ...`);
const domainInfo = await spaceship('GET', `/v1/domains/${domain}`, null, { tolerant: true });
const currentNS = domainInfo.json && domainInfo.json.nameservers ? domainInfo.json.nameservers.hosts : [];
const currentProvider = domainInfo.json && domainInfo.json.nameservers ? domainInfo.json.nameservers.provider : '';
const alreadyCF = currentNS.some((h) => h.includes('cloudflare.com'));
if (alreadyCF && currentProvider !== 'basic') {
  console.log(`  ✓ NS 已指向 Cloudflare: ${currentNS.join(', ')}，跳过`);
} else {
  console.log(`  ℹ️ 当前 NS: ${currentNS.join(', ') || '(默认)'} → 切换中...`);
  const nsRes = await spaceship('PUT', `/v1/domains/${domain}/nameservers`, {
    provider: 'custom',
    hosts: zoneNS,
  }, { tolerant: true });
  if (nsRes.ok) {
    console.log(`  ✓ NS 已切换: ${zoneNS.join(', ')}（全球生效通常几分钟至 1 小时）`);
  } else {
    console.warn(`  ⚠️ NS 切换失败（HTTP ${nsRes.status}），可稍后在 spaceship.com 手动设置: ${zoneNS.join(', ')}`);
  }
}

// ---------- 步骤 4：Pages 项目（Git 关联） ----------
console.log(`\n[4/5] Pages 项目 ${projectName}（Git: ${repoOwner}/${repoName}）...`);
let projectExists = false;
const projLookup = await cf('GET', `/accounts/${CF_ACCOUNT}/pages/projects/${projectName}`, null, { tolerant: true });
if (projLookup.status === 200) {
  projectExists = true;
  console.log('  ✓ Pages 项目已存在，跳过创建');
  // 已有项目：补注入 Resend 环境变量（幂等，未配置密钥时跳过）
  const rv = resendEnvVars(domain);
  if (Object.keys(rv).length) {
    const patchRes = await cf('PATCH', `/accounts/${CF_ACCOUNT}/pages/projects/${projectName}`, {
      deployment_configs: { production: { env_vars: rv } },
    }, { tolerant: true });
    if (patchRes.ok) console.log('  ✓ Resend 环境变量已注入（production）');
    else console.log('  ⚠️ Resend 环境变量注入失败，可稍后在 CF Dashboard → Settings → Environment variables 手动添加');
  }
} else {
  const rv = resendEnvVars(domain);
  const projRes = await cf('POST', `/accounts/${CF_ACCOUNT}/pages/projects`, {
    name: projectName,
    production_branch: 'main',
    source: {
      type: 'github',
      config: {
        owner: repoOwner,
        repo_name: repoName,
        production_branch: 'main',
        deployments_enabled: true,
        pr_comments_enabled: true,
      },
    },
    build_config: {
      build_command: 'npm run build',
      destination_dir: 'out',
    },
    ...(Object.keys(rv).length ? { deployment_configs: { production: { env_vars: rv } } } : {}),
  }, { tolerant: true });

  if (projRes.status === 200 || projRes.json && projRes.json.success) {
    console.log(`  ✓ Pages 项目已创建（Git 集成，push main 自动构建部署${Object.keys(rv).length ? '，含 Resend 环境变量' : ''}）`);
  } else {
    const msg = projRes.json && projRes.json.errors ? JSON.stringify(projRes.json.errors) : `HTTP ${projRes.status}`;
    if (String(msg).includes('app') || String(msg).toLowerCase().includes('install')) {
      console.error(`  ✗ 创建失败: ${msg}
     → 需要先安装 Cloudflare Pages GitHub App: dash.cloudflare.com → Workers & Pages → Create → Pages → Connect to Git → 安装并授权 ${repoOwner} 的仓库（一次性操作）`);
    } else {
      console.error(`  ✗ 创建失败: ${msg}`);
    }
    process.exit(1);
  }
}

// ---------- 步骤 5：自定义域名 + DNS ----------
console.log(`\n[5/5] 绑定自定义域名 ${domain} ...`);
const pagesDomainTarget = `${projectName}.pages.dev`;

// 5a. Pages 域名绑定
const domainLookup = await cf('GET', `/accounts/${CF_ACCOUNT}/pages/projects/${projectName}/domains`, null, { tolerant: true });
const bound = domainLookup.json && domainLookup.json.result && domainLookup.json.result.some((d) => d.name === domain);
if (bound) {
  console.log('  ✓ 域名已绑定，跳过');
} else {
  const bindRes = await cf('POST', `/accounts/${CF_ACCOUNT}/pages/projects/${projectName}/domains`, { name: domain }, { tolerant: true });
  if (bindRes.status === 200 || bindRes.json && bindRes.json.success) {
    console.log('  ✓ 域名已绑定到 Pages 项目');
  } else {
    console.warn(`  ⚠️ 绑定响应异常（${bindRes.status}），继续配置 DNS`);
  }
}

// 5b. CNAME 记录（apex 由 CF 自动做 CNAME flattening）
const dnsLookup = await cf('GET', `/zones/${zoneId}/dns_records?name=${domain}&type=CNAME`, null, { tolerant: true });
const hasRecord = dnsLookup.json && dnsLookup.json.result && dnsLookup.json.result.some((r) => r.content === pagesDomainTarget);
if (hasRecord) {
  console.log('  ✓ CNAME 记录已存在，跳过');
} else {
  const dnsRes = await cf('POST', `/zones/${zoneId}/dns_records`, {
    type: 'CNAME',
    name: domain,
    content: pagesDomainTarget,
    proxied: true,
    ttl: 1,
  }, { tolerant: true });
  if (dnsRes.status === 200 || dnsRes.json && dnsRes.json.success) {
    console.log(`  ✓ CNAME: ${domain} → ${pagesDomainTarget}（已开启代理，自动 HTTPS）`);
  } else {
    console.warn(`  ⚠️ DNS 记录创建失败，可手动添加 CNAME ${domain} → ${pagesDomainTarget}`);
  }
}

// ---------- 汇总 ----------
console.log(`
========================================================
🎉 上线编排完成
   站点:      https://${domain}
   Pages:     https://${pagesDomainTarget}（Git: ${repoOwner}/${repoName}）
   NS(注册商): ${zoneNS ? zoneNS.join(', ') : '见 Cloudflare Zone'}

后续：
   1. NS 全球生效后 Zone 状态变 active（通常几分钟~1 小时，可到 CF 控制台查看）
   2. push 任意提交到 main → 自动构建部署
   3. HTTPS 证书在域名生效后由 Pages 自动签发
   4. 建议把 https://${domain} 配置进仓库 Variable SITE_URL
========================================================`);

// ---------- 工具：轮询 Spaceship 异步操作 ----------
async function pollSpaceshipOp(opId) {
  const maxAttempts = 60;
  for (let i = 0; i < maxAttempts; i++) {
    await new Promise((r) => setTimeout(r, 5000));
    const res = await spaceship('GET', `/v1/async-operations/${opId}`, null, { tolerant: true });
    const status = res.json && res.json.status;
    if (status === 'success') return true;
    if (status === 'failed') {
      console.error(`  ✗ 异步操作失败: ${JSON.stringify(res.json).slice(0, 200)}`);
      process.exit(1);
    }
    process.stdout.write('  .');
  }
  console.log('\n  ⚠️ 等待超时（5 分钟），可稍后用 operationId 查询: ' + opId);
  return false;
}

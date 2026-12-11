/**
 * Newsletter 订阅 —— Cloudflare Pages Function
 * 路由：POST /api/subscribe  （functions/ 目录由 CF Pages Git 集成自动部署）
 *
 * 依赖环境变量（launch-site.mjs 创建 Pages 项目时自动注入）：
 *   RESEND_API_KEY      Resend API 密钥（必需）
 *   RESEND_FROM         发件地址，如 "Newsletter <no-reply@devocash.com>"（留空回退 onboarding@resend.dev，只能发给账户本人）
 *   RESEND_NOTIFY_EMAIL 新订阅通知收件邮箱（站主）
 *
 * 行为：
 *   1. 校验邮箱格式（防注入）
 *   2. 给站主发"新订阅者"通知（配置了 RESEND_NOTIFY_EMAIL 时）
 *   3. 给订阅者发欢迎邮件（发件域名已验证时；失败不影响订阅状态返回）
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function sendEmail(env, { to, subject, html, text }) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.RESEND_FROM || 'Newsletter <onboarding@resend.dev>',
      to: Array.isArray(to) ? to : to.split(',').map((s) => s.trim()).filter(Boolean),
      subject,
      html,
      text,
    }),
  });
  if (!res.ok) {
    const err = await res.text().catch(() => '');
    throw new Error(`Resend HTTP ${res.status}: ${err.slice(0, 200)}`);
  }
  return res.json();
}

export async function onRequestPost(context) {
  const { request, env } = context;

  if (!env.RESEND_API_KEY) {
    return json({ error: 'Email service not configured' }, 503);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON body' }, 400);
  }

  const email = String(body.email || '').trim().toLowerCase();
  const site = String(body.site || 'this site').slice(0, 60); // 站名仅用于文案，防注入截断

  if (!EMAIL_RE.test(email) || email.length > 254) {
    return json({ error: 'Please enter a valid email address' }, 400);
  }

  // 1. 站主通知
  if (env.RESEND_NOTIFY_EMAIL) {
    try {
      await sendEmail(env, {
        to: env.RESEND_NOTIFY_EMAIL,
        subject: `New newsletter subscriber (${site})`,
        text: `New subscriber on ${site}: ${email}\nTime: ${new Date().toISOString()}`,
        html: `<p>New subscriber on <strong>${site}</strong>: <code>${email}</code></p><p>Time: ${new Date().toISOString()}</p>`,
      });
    } catch (e) {
      console.error('notify email failed:', e.message);
    }
  }

  // 2. 订阅者欢迎邮件（发件域名验证后送达；失败不阻断订阅）
  try {
    await sendEmail(env, {
      to: email,
      subject: `Welcome to ${site}`,
      text: `Thanks for subscribing to ${site}! You'll hear from us whenever there's something worth reading.\n\nYou can unsubscribe at any time by replying to this email.`,
      html: `<h2>Welcome to ${site}</h2><p>Thanks for subscribing! You'll hear from us whenever there's something worth reading.</p><p style="color:#888;font-size:12px">You can unsubscribe at any time by replying to this email.</p>`,
    });
  } catch (e) {
    console.error('welcome email failed:', e.message);
  }

  return json({ ok: true });
}

// 其余方法不允许
export async function onRequest() {
  return json({ error: 'Method not allowed' }, 405);
}

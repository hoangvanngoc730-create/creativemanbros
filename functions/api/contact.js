/**
 * 联系表单 —— Cloudflare Pages Function
 * 路由：POST /api/contact
 *
 * 环境变量同 functions/api/subscribe.js（RESEND_API_KEY / RESEND_FROM / RESEND_NOTIFY_EMAIL）
 *
 * 行为：
 *   1. 校验字段（姓名/邮箱/主题/正文，长度限制防注入）
 *   2. 给站主发完整留言（配置了 RESEND_NOTIFY_EMAIL 时）
 *   3. 给发件人发确认回执（域名验证后送达）
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function clean(value, max) {
  return String(value || '').trim().slice(0, max);
}

async function sendEmail(env, { to, subject, html, text, replyTo }) {
  const payload = {
    from: env.RESEND_FROM || 'Contact <onboarding@resend.dev>',
    to: [to],
    subject,
    html,
    text,
  };
  if (replyTo) payload.reply_to = replyTo;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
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
  if (!env.RESEND_NOTIFY_EMAIL) {
    return json({ error: 'Contact form is not configured yet' }, 503);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid JSON body' }, 400);
  }

  const name = clean(body.name, 80);
  const email = clean(body.email, 254).toLowerCase();
  const subject = clean(body.subject, 120);
  const message = clean(body.message, 5000);
  const site = clean(body.site, 60) || 'this site';

  if (!name || !EMAIL_RE.test(email) || !subject || !message) {
    return json({ error: 'Please fill in all fields with a valid email address' }, 400);
  }

  // 1. 站主收完整留言（reply_to 直达发件人）
  try {
    await sendEmail(env, {
      to: env.RESEND_NOTIFY_EMAIL,
      subject: `[${site}] ${subject}`,
      replyTo: email,
      text: `From: ${name} <${email}>\nSubject: ${subject}\n\n${message}`,
      html: `<p><strong>From:</strong> ${name} &lt;${email}&gt;</p><p><strong>Subject:</strong> ${subject}</p><hr><p>${message.replace(/\n/g, '<br>')}</p>`,
    });
  } catch (e) {
    console.error('contact notify failed:', e.message);
    return json({ error: 'Message could not be delivered. Please try again later.' }, 500);
  }

  // 2. 发件人回执（失败不阻断）
  try {
    await sendEmail(env, {
      to: email,
      subject: `We've received your message — ${site}`,
      text: `Hi ${name},\n\nThanks for getting in touch with ${site}. We've received your message and will reply as soon as possible.\n\nYour message:\n"${subject}"`,
      html: `<p>Hi ${name},</p><p>Thanks for getting in touch with <strong>${site}</strong>. We've received your message and will reply as soon as possible.</p><p style="color:#888;font-size:12px">Your subject line: "${subject}"</p>`,
    });
  } catch (e) {
    console.error('contact receipt failed:', e.message);
  }

  return json({ ok: true });
}

export async function onRequest() {
  return json({ error: 'Method not allowed' }, 405);
}

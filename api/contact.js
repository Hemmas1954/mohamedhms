import { Resend } from 'resend';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_SUBMIT_MS = 1500;
const MAX_FORM_AGE_MS = 24 * 60 * 60 * 1000;

function stripHeaderBreaks(value) {
  return String(value ?? '').replace(/[\r\n]+/g, ' ').trim();
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function validateContactPayload(rawBody, nowMs = Date.now()) {
  const body = rawBody && typeof rawBody === 'object' ? rawBody : {};

  // Honeypot trap
  const honeypot = String(body.company_website ?? '').trim();
  if (honeypot !== '') {
    return {
      ok: false,
      status: 400,
      payload: {
        success: false,
        code: 'spam_detected',
        message: 'Unable to process this submission.'
      }
    };
  }

  // Timing guard (prevents instant automated bot posts)
  const loadedAt = Number(body.form_loaded_at);
  const elapsed = nowMs - loadedAt;
  if (!Number.isFinite(loadedAt) || elapsed < MIN_SUBMIT_MS || elapsed > MAX_FORM_AGE_MS) {
    return {
      ok: false,
      status: 400,
      payload: {
        success: false,
        code: 'timing_invalid',
        message: 'Please take a moment to review your message and submit again.'
      }
    };
  }

  const name = stripHeaderBreaks(body.name).slice(0, 120);
  const email = stripHeaderBreaks(body.email).slice(0, 254);
  const projectType = stripHeaderBreaks(body.project_type).slice(0, 120) || 'Website Project Inquiry';
  const message = String(body.message ?? '').trim().slice(0, 5000);

  const fields = {};
  if (name.length < 2) {
    fields.name = 'Please enter your name (at least 2 characters).';
  }
  if (!EMAIL_RE.test(email)) {
    fields.email = 'Please enter a valid email address.';
  }
  if (message.length < 10) {
    fields.message = 'Please write a short description of your website project (at least 10 characters).';
  }

  if (Object.keys(fields).length > 0) {
    return {
      ok: false,
      status: 400,
      payload: {
        success: false,
        code: 'validation_error',
        message: 'Please check the highlighted fields below.',
        fields
      }
    };
  }

  return {
    ok: true,
    data: { name, email, projectType, message }
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({
      success: false,
      code: 'method_not_allowed',
      message: 'Method not allowed.'
    });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }

  const check = validateContactPayload(body);
  if (!check.ok) {
    return res.status(check.status).json(check.payload);
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      success: false,
      code: 'service_unconfigured',
      message: 'Email service is not configured yet. Please email hemmasmohamed7@gmail.com directly or book via Cal.com.'
    });
  }

  const { name, email, projectType, message } = check.data;
  const toEmail = process.env.CONTACT_TO_EMAIL || 'hemmasmohamed7@gmail.com';
  const fromEmail = process.env.CONTACT_FROM_EMAIL || 'Hemmas Portfolio <onboarding@resend.dev>';

  const resend = new Resend(apiKey);
  const subject = `[Website Inquiry] ${projectType} — ${name}`;
  const textBody = [
    'New website inquiry from your Vercel portfolio:',
    '',
    `Name: ${name}`,
    `Email: ${email}`,
    `Service Needed: ${projectType}`,
    '',
    'Message:',
    message
  ].join('\n');

  const htmlBody = `
    <div style="font-family: Inter, Arial, sans-serif; background:#0B0A09; color:#F5F2EB; padding:28px; border-radius:10px; border:1px solid #2A2620;">
      <p style="margin:0 0 8px; color:#C8A26A; font-size:12px; letter-spacing:0.12em; text-transform:uppercase;">New Portfolio Inquiry</p>
      <h2 style="margin:0 0 18px; color:#F5F2EB; font-size:20px;">${escapeHtml(projectType)}</h2>
      <p style="margin:0 0 8px; color:#D2CCC1;"><strong>Name:</strong> ${escapeHtml(name)}</p>
      <p style="margin:0 0 8px; color:#D2CCC1;"><strong>Email:</strong> ${escapeHtml(email)}</p>
      <p style="margin:0 0 16px; color:#D2CCC1;"><strong>Service Needed:</strong> ${escapeHtml(projectType)}</p>
      <div style="padding:16px; background:#151412; border-left:2px solid #C8A26A; border-radius:6px; color:#F5F2EB; white-space:pre-wrap; line-height:1.6;">${escapeHtml(message)}</div>
    </div>
  `;

  try {
    const { error } = await resend.emails.send({
      from: fromEmail,
      to: [toEmail],
      replyTo: email,
      subject,
      text: textBody,
      html: htmlBody
    });

    if (error) {
      return res.status(502).json({
        success: false,
        code: 'mail_failed',
        message: 'Unable to send email right now. Please email hemmasmohamed7@gmail.com directly or book via Cal.com.'
      });
    }

    return res.status(200).json({
      success: true,
      message: `Thank you, ${name}. Your message has been sent and I will reply soon.`
    });
  } catch {
    return res.status(502).json({
      success: false,
      code: 'mail_failed',
      message: 'Unable to send email right now. Please email hemmasmohamed7@gmail.com directly or book via Cal.com.'
    });
  }
}

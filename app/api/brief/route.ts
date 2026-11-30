import { NextRequest, NextResponse } from 'next/server';

const TG_BOT_TOKEN = process.env.TG_BOT_TOKEN;
const TG_CHAT_ID   = process.env.TG_CHAT_ID;

interface DetailItem { label: string; value: string }
interface BriefPayload {
  service: string;
  details: DetailItem[];
  name: string;
  company: string;
  contact: string;
  budget: string;
  timeline: string;
  references: string;
  comment: string;
  website?: string; // honeypot
}

const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX = 5;
const ipRequests = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = ipRequests.get(ip);
  if (!record || now > record.resetAt) {
    ipRequests.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (record.count >= RATE_LIMIT_MAX) return false;
  record.count += 1;
  return true;
}

function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function truncateField(s: string, maxLen = 700): string {
  const trimmed = s.trim();
  return trimmed.length > maxLen ? trimmed.slice(0, maxLen) + '…' : trimmed;
}

function buildTelegramText(d: BriefPayload): string {
  const detailBlock = (d.details ?? [])
    .filter(i => i.value)
    .map(i => `<b>${escapeHtml(truncateField(i.label, 120))}:</b> ${escapeHtml(truncateField(i.value, 400))}`)
    .join('\n');

  const text = [
    `📋 <b>Новый бриф — ${escapeHtml(truncateField(d.service, 120))}</b>`,
    '',
    `<b>👤 ${escapeHtml(truncateField(d.name, 120))}</b>${d.company ? ` · ${escapeHtml(truncateField(d.company, 120))}` : ''}`,
    `<b>📞</b> ${escapeHtml(truncateField(d.contact, 160))}`,
    '',
    '──────────────────',
    '<b>📝 Проект</b>',
    '',
    detailBlock,
    '',
    '──────────────────',
    '<b>💼 Условия</b>',
    '',
    `<b>Бюджет:</b> ${escapeHtml(truncateField(d.budget || 'не указан', 100))}`,
    `<b>Сроки:</b> ${escapeHtml(truncateField(d.timeline || 'не указаны', 100))}`,
    ...(d.references ? ['', '──────────────────', `<b>🔗 Референсы:</b>\n${escapeHtml(truncateField(d.references, 800))}`] : []),
    ...(d.comment ? ['', `<b>💬 Комментарий:</b>\n${escapeHtml(truncateField(d.comment, 800))}`] : []),
  ].join('\n');

  return text.length > 4000 ? text.slice(0, 4000) + '…' : text;
}

async function sendTelegram(text: string) {
  if (!TG_BOT_TOKEN || !TG_CHAT_ID) {
    throw new Error('TG_BOT_TOKEN or TG_CHAT_ID is not configured');
  }
  const res = await fetch(`https://api.telegram.org/bot${TG_BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: TG_CHAT_ID, text, parse_mode: 'HTML' }),
  });
  if (!res.ok) throw new Error('TG: ' + (await res.text()));
}

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
    if (!checkRateLimit(ip)) {
      return NextResponse.json({ error: 'Слишком много запросов. Попробуйте через несколько минут.' }, { status: 429 });
    }

    const data: BriefPayload = await req.json();

    // Silently accept if honeypot is filled by a bot
    if (data.website && data.website.trim() !== '') {
      return NextResponse.json({ ok: true });
    }

    if (!data.name?.trim() || !data.contact?.trim() || !data.service) {
      return NextResponse.json({ error: 'Заполните обязательные поля' }, { status: 400 });
    }

    await sendTelegram(buildTelegramText(data));
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error('Brief API error:', e);
    return NextResponse.json({ error: 'Не удалось отправить. Напишите напрямую в Telegram @shinkarevq.' }, { status: 500 });
  }
}

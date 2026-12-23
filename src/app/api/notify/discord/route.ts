import { NextResponse } from 'next/server';
import {
  isDiscordWebhookConfigured,
  sendDiscordEmbed,
  type DiscordNotificationPayload,
} from '@/lib/discordWebhook';
import { verifyFirebaseIdToken } from '@/lib/googleDriveServer';
import { checkRateLimit } from '@/lib/rateLimit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!isDiscordWebhookConfigured()) {
    return NextResponse.json({ sent: false });
  }

  const authHeader = request.headers.get('authorization') ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const verified = await verifyFirebaseIdToken(token);
  if (!verified) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const rl = checkRateLimit('discord', verified.uid, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { sent: false, error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSec) } }
    );
  }

  try {
    const body = (await request.json()) as Partial<DiscordNotificationPayload>;
    if (!body.title || !body.description || !body.eventType) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    const safeFields = Array.isArray(body.fields)
      ? body.fields.slice(0, 6).map((f) => ({
          name: String(f?.name ?? '').slice(0, 80),
          value: String(f?.value ?? '').slice(0, 200),
          inline: Boolean(f?.inline),
        }))
      : undefined;

    const sent = await sendDiscordEmbed({
      eventType: body.eventType,
      title: String(body.title).slice(0, 160),
      description: String(body.description).slice(0, 1000),
      url: typeof body.url === 'string' ? body.url.slice(0, 300) : undefined,
      color: typeof body.color === 'number' ? body.color : undefined,
      fields: safeFields,
    });
    return NextResponse.json({ sent });
  } catch (err) {
    console.error('Discord notify error:', err);
    return NextResponse.json({ sent: false });
  }
}

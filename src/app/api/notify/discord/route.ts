import { NextResponse } from 'next/server';
import {
  isDiscordWebhookConfigured,
  sendDiscordEmbed,
  type DiscordNotificationPayload,
} from '@/lib/discordWebhook';
import { verifyFirebaseIdToken } from '@/lib/googleDriveServer';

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

  try {
    const body = (await request.json()) as Partial<DiscordNotificationPayload>;
    if (!body.title || !body.description || !body.eventType) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    const sent = await sendDiscordEmbed({
      eventType: body.eventType,
      title: String(body.title),
      description: String(body.description),
      url: typeof body.url === 'string' ? body.url : undefined,
      color: typeof body.color === 'number' ? body.color : undefined,
      fields: Array.isArray(body.fields) ? body.fields : undefined,
    });
    return NextResponse.json({ sent });
  } catch (err) {
    console.error('Discord notify error:', err);
    return NextResponse.json({ sent: false });
  }
}

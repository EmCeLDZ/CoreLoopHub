export interface DiscordEmbedField {
  name: string;
  value: string;
  inline?: boolean;
}

export interface DiscordNotificationPayload {
  eventType:
    | 'asset_added'
    | 'task_claimed'
    | 'task_released'
    | 'task_completed'
    | 'poll_created'
    | 'event_created'
    | 'announcement_created'
    | 'pitch_created';
  title: string;
  description: string;
  url?: string;
  color?: number;
  fields?: DiscordEmbedField[];
}

export function isDiscordWebhookConfigured(): boolean {
  const url = process.env.DISCORD_WEBHOOK_URL ?? '';
  return url.startsWith('https://discord.com/api/webhooks/') || url.startsWith('https://discordapp.com/api/webhooks/');
}

export async function sendDiscordEmbed(
  payload: DiscordNotificationPayload
): Promise<boolean> {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL ?? '';
  if (!isDiscordWebhookConfigured()) {
    return false;
  }

  const embed: Record<string, unknown> = {
    title: payload.title.slice(0, 200),
    description: payload.description.slice(0, 1500),
    color: payload.color ?? 0x38bdf8,
    timestamp: new Date().toISOString(),
    footer: { text: 'CoreLoop Project Hub' },
  };
  if (payload.url && /^https?:\/\//.test(payload.url)) {
    embed.url = payload.url;
  }
  if (payload.fields && payload.fields.length > 0) {
    embed.fields = payload.fields.slice(0, 6).map((f) => ({
      name: f.name.slice(0, 100),
      value: f.value.slice(0, 500),
      inline: Boolean(f.inline),
    }));
  }

  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'CoreLoop Hub',
      embeds: [embed],
    }),
  });
  return res.ok;
}

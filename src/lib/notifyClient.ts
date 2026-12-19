import type { DiscordNotificationPayload } from '@/lib/discordWebhook';

export async function notifyDiscordClient(
  idToken: string | undefined,
  payload: DiscordNotificationPayload
): Promise<void> {
  if (!idToken) return;
  try {
    await fetch('/api/notify/discord', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch {
    // Non-blocking notification — never interrupt user actions
  }
}

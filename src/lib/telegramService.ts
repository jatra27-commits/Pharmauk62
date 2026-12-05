import { OrderRecord } from '../types';

/**
 * Dispatches a new order notification via the backend Express proxy,
 * which reads live Telegram Bot credentials from Firebase Firestore (settings/store_config)
 * or server environment variables so bot tokens are never hardcoded in client code.
 */
export async function sendTelegramOrderNotificationClient(order: OrderRecord): Promise<boolean> {
  try {
    const res = await fetch('/api/telegram/notify-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order)
    });
    if (!res.ok) return false;
    const data = await res.json();
    return Boolean(data.success);
  } catch (err) {
    console.warn('[Telegram] Order notification proxy error:', err);
    return false;
  }
}

export interface TelegramTestResult {
  success: boolean;
  message: string;
  reason?: string;
}

/** Sends a real test order notification using provided or saved Firebase Telegram credentials */
export async function testTelegramBotConfig(params: {
  botToken?: string;
  chatId?: string;
  headerText?: string;
}): Promise<TelegramTestResult> {
  try {
    const res = await fetch('/api/telegram/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params)
    });
    const data = await res.json();
    return {
      success: Boolean(data.success),
      message: data.message || (data.success ? 'Test notification sent!' : 'Failed to send test alert.'),
      reason: data.reason
    };
  } catch (err: any) {
    return {
      success: false,
      message: err?.message || 'Network error while testing Telegram Bot.'
    };
  }
}

export interface TelegramBotStatusResult {
  configured: boolean;
  chatIdConfigured?: boolean;
  bot?: { id?: number; first_name?: string; username?: string };
  botUrl?: string | null;
  error?: string;
}

/** Checks Bot Token validity via server proxy without exposing tokens in logs */
export async function verifyTelegramBotToken(params: {
  botToken?: string;
  chatId?: string;
}): Promise<TelegramBotStatusResult> {
  try {
    const res = await fetch('/api/telegram/status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params)
    });
    return await res.json();
  } catch (err: any) {
    return {
      configured: false,
      error: err?.message || 'Unable to verify bot token.'
    };
  }
}

export interface TelegramDetectedChat {
  id: string;
  title: string;
  username?: string;
  type: string;
}

/** Auto-detects personal/group/channel Chat IDs from recent /start messages sent to the bot */
export async function detectTelegramChatIds(botToken?: string): Promise<{
  success: boolean;
  chats: TelegramDetectedChat[];
  message: string;
}> {
  try {
    const res = await fetch('/api/telegram/detect-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ botToken })
    });
    const data = await res.json();
    return {
      success: Boolean(data.success),
      chats: Array.isArray(data.chats) ? data.chats : [],
      message: data.message || 'Could not detect Chat ID.'
    };
  } catch (err: any) {
    return {
      success: false,
      chats: [],
      message: err?.message || 'Network error while detecting Chat ID.'
    };
  }
}

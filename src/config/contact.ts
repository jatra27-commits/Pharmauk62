export const CONTACT_INFO = {
  phone: '07460 611908',
  phoneFormatted: '+44 7460 611908',
  phoneRaw: '07460611908',
  phoneInternationalRaw: '447460611908',
  whatsappNumber: '+44 7460 611908',
  whatsappDisplay: '+44 7460 611908',
  whatsappShortUrl: 'https://wa.me/447460611908',
  whatsappLink: 'https://wa.me/447460611908',
  telegramHandle: '@bossofbenzoo',
  telegramUrl: 'https://t.me/bossofbenzoo',
  supportEmail: 'support@puresleeppharma.co.uk',
};

/**
 * Returns the direct Telegram URL.
 */
export function getTelegramUrl(): string {
  return CONTACT_INFO.telegramUrl;
}

/**
 * Returns the direct WhatsApp URL.
 * If text is provided, appends the message query param so the customer
 * has their order / question pre-filled in their chat.
 */
export function getWhatsAppUrl(text?: string): string {
  if (text) {
    return `https://wa.me/447460611908?text=${encodeURIComponent(text)}`;
  }
  return CONTACT_INFO.whatsappShortUrl;
}

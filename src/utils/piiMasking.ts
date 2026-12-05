import { OrderRecord } from '../types';

export const MASKED_PLACEHOLDER = '••••••••••';

/**
 * Completely hides customer phone numbers for admin privacy compliance.
 */
export function maskPhone(phone?: string): string {
  if (!phone || !phone.trim()) return 'Not provided';
  return MASKED_PLACEHOLDER;
}

/**
 * Completely hides customer email addresses for admin privacy compliance.
 */
export function maskEmail(email?: string): string {
  if (!email || !email.trim()) return 'Not provided';
  return MASKED_PLACEHOLDER;
}

/**
 * Masks individual words in a street address or city keeping only a short visible prefix.
 */
function maskSegment(value: string, visibleChars: number): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (trimmed.length <= visibleChars) {
    return trimmed[0] + '•••';
  }
  const hiddenLen = Math.min(6, Math.max(3, trimmed.length - visibleChars));
  return `${trimmed.slice(0, visibleChars)}${'•'.repeat(hiddenLen)}`;
}

/**
 * Partially masks street address (e.g. "14 Belgrave Crescent" -> "14 Bel•••••• Cre•••••").
 */
export function maskAddress(address?: string): string {
  if (!address || !address.trim()) return '••••••';
  return address
    .trim()
    .split(/\s+/)
    .map((part, idx) => {
      if (idx === 0 && /^\d+[a-zA-Z]?$/.test(part)) return part;
      return maskSegment(part, 3);
    })
    .join(' ');
}

/**
 * Partially masks city / town name (e.g. "Manchester" -> "Man•••••").
 */
export function maskCity(city?: string): string {
  if (!city || !city.trim()) return '';
  return maskSegment(city, 3);
}

/**
 * Partially masks UK postcode (e.g. "M4 5AB" -> "M4 •••", "SW1A 1AA" -> "SW1A •••").
 */
export function maskPostcode(postcode?: string): string {
  if (!postcode || !postcode.trim()) return '•••';
  const normalized = postcode.trim().toUpperCase();
  const parts = normalized.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0]} •••`;
  }
  if (normalized.length > 3) {
    return `${normalized.slice(0, normalized.length - 3)} •••`;
  }
  return `${normalized.slice(0, 1)}•••`;
}

/**
 * Validates that a URL uses an allowed http/https protocol to prevent javascript:/data: injection.
 */
export function isSafeHttpUrl(url?: string): boolean {
  if (!url || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Builds a plain-text order summary strictly using masked PII.
 * Safe for Copy Summary and WhatsApp share actions.
 */
export function buildMaskedOrderSummary(order: OrderRecord): string {
  const itemsList = (order.items || [])
    .map(
      (it) =>
        `• ${it.product?.name || 'Medication'} (${it.selectedPack?.label || 'Standard'}) x${it.quantity || 1} — £${(
          (it.selectedPack?.price || it.product?.basePrice || 0) * (it.quantity || 1)
        ).toFixed(2)}`
    )
    .join('\n');

  const maskedAddr = [
    maskAddress(order.deliveryAddress),
    maskCity(order.city),
    maskPostcode(order.postcode)
  ]
    .filter(Boolean)
    .join(', ');

  const lines = [
    `PureSleep Pharma — Order Summary (Masked PII)`,
    `Order ID: ${order.id}`,
    `Date: ${order.date || 'Recent'}`,
    `Status: ${order.status}`,
    `Payment: ${order.paymentStatus} (${order.paymentMethod?.replace('_', ' ').toUpperCase() || 'N/A'})`,
    `Customer: ${order.customerName}`,
    `Phone: ${maskPhone(order.phone)}`,
    `Email: ${maskEmail(order.email)}`,
    `Address: ${maskedAddr}`,
    `Items:\n${itemsList || '• N/A'}`,
    `Total: £${(order.total || 0).toFixed(2)}`
  ];

  if (order.trackingNumber) {
    lines.push(`Tracking No: ${order.trackingNumber}`);
  }
  if (order.trackingUrl && isSafeHttpUrl(order.trackingUrl)) {
    lines.push(`Tracking Link: ${order.trackingUrl.trim()}`);
  }
  if (order.loyaltyPointsUnlocked) {
    lines.push(`Loyalty Points: Unlocked (+${order.loyaltyPointsAwarded || 0} pts)`);
  }

  return lines.join('\n');
}

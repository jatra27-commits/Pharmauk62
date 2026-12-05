import { OrderRecord } from '../types';
import { maskAddress, maskCity, maskEmail, maskPhone, maskPostcode } from './piiMasking';

const ALLOWED_APPS_SCRIPT_HOSTS = new Set([
  'script.google.com',
  'script.googleusercontent.com'
]);

/**
 * Strictly validates that a webhook URL is an HTTPS Google Apps Script endpoint.
 */
export function validateAppsScriptUrl(url?: string): { valid: boolean; reason?: string } {
  if (!url || !url.trim()) {
    return { valid: false, reason: 'Webhook URL is empty.' };
  }
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:') {
      return { valid: false, reason: 'Webhook URL must use HTTPS.' };
    }
    const host = parsed.hostname.toLowerCase();
    if (!ALLOWED_APPS_SCRIPT_HOSTS.has(host)) {
      return {
        valid: false,
        reason: 'Only official Google Apps Script URLs (script.google.com) are allowed.'
      };
    }
    if (!parsed.pathname.includes('/macros/')) {
      return {
        valid: false,
        reason: 'URL must be a deployed Google Apps Script Web App (/macros/s/.../exec).'
      };
    }
    return { valid: true };
  } catch {
    return { valid: false, reason: 'Invalid URL format.' };
  }
}

export interface SheetSyncResult {
  ok: boolean;
  message: string;
}

/**
 * Sends a deduplicated order upsert payload (keyed by orderId) to Google Sheets via Apps Script.
 */
export async function syncOrderToGoogleSheets(
  webhookUrl: string | undefined,
  order: OrderRecord,
  eventType: 'new_order' | 'status_update' = 'status_update'
): Promise<SheetSyncResult> {
  const check = validateAppsScriptUrl(webhookUrl);
  if (!check.valid || !webhookUrl) {
    return { ok: false, message: check.reason || 'Invalid webhook URL' };
  }

  const itemsSummary = (order.items || [])
    .map((it) => `${it.product?.name || 'Item'} (${it.selectedPack?.label || 'Pack'}) x${it.quantity || 1}`)
    .join('; ');

  const payload = {
    action: 'upsert_order',
    eventType,
    orderId: order.id,
    date: order.date || new Date().toLocaleDateString('en-GB'),
    status: order.status,
    paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    totalGbp: Number((order.total || 0).toFixed(2)),
    shippingFeeGbp: Number((order.shippingFee || 0).toFixed(2)),
    customerName: order.customerName,
    phoneMasked: maskPhone(order.phone),
    emailMasked: maskEmail(order.email),
    addressMasked: [maskAddress(order.deliveryAddress), maskCity(order.city)].filter(Boolean).join(', '),
    postcodeMasked: maskPostcode(order.postcode),
    items: itemsSummary,
    trackingNumber: order.trackingNumber || '',
    trackingUrl: order.trackingUrl || '',
    loyaltyPointsUnlocked: Boolean(order.loyaltyPointsUnlocked),
    loyaltyPointsAwarded: order.loyaltyPointsAwarded || 0,
    updatedAt: new Date().toISOString()
  };

  try {
    // Use text/plain + no-cors fallback so Google Apps Script accepts cross-origin POST reliably
    await fetch(webhookUrl.trim(), {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(payload)
    });

    return {
      ok: true,
      message: `Order ${order.id} synced to Google Sheets (deduplicated by Order ID).`
    };
  } catch (err) {
    console.warn('[GoogleSheetsSync] Error syncing order:', err);
    return {
      ok: false,
      message: 'Failed to reach Google Apps Script webhook. Check deployment access.'
    };
  }
}

/**
 * Dispatches a harmless test ping payload to verify the Apps Script webhook.
 */
export async function testGoogleSheetsWebhook(webhookUrl: string | undefined): Promise<SheetSyncResult> {
  const check = validateAppsScriptUrl(webhookUrl);
  if (!check.valid || !webhookUrl) {
    return { ok: false, message: check.reason || 'Invalid webhook URL' };
  }

  try {
    await fetch(webhookUrl.trim(), {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify({
        action: 'ping',
        source: 'PureSleep Pharma Admin',
        timestamp: new Date().toISOString()
      })
    });

    return {
      ok: true,
      message: 'Test webhook request sent! Check your Google Sheet for a status row or execution log.'
    };
  } catch (err) {
    console.warn('[GoogleSheetsSync] Test webhook failed:', err);
    return {
      ok: false,
      message: 'Could not reach webhook. Verify the URL and set Web App access to "Anyone".'
    };
  }
}

export const GOOGLE_APPS_SCRIPT_TEMPLATE = `// PureSleep Pharma — Real-Time Deduplicated Order Sync (Google Apps Script)
// 1. Open your Google Sheet -> Extensions -> Apps Script
// 2. Paste this code & click Deploy -> New deployment -> Web app
// 3. Execute as: Me | Who has access: Anyone
// 4. Copy the Web App URL (https://script.google.com/macros/s/.../exec) into Admin Settings

const SHEET_NAME = 'Orders';
const HEADERS = [
  'Order ID', 'Date', 'Status', 'Payment Status', 'Payment Method',
  'Total (£)', 'Shipping (£)', 'Customer', 'Phone (Masked)', 'Email (Masked)',
  'Address (Masked)', 'Postcode (Masked)', 'Items', 'Tracking Number',
  'Tracking Link', 'Loyalty Unlocked', 'Loyalty Points', 'Last Updated'
];

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents || '{}');
    const sheet = getOrCreateSheet();

    if (data.action === 'ping') {
      return ContentService
        .createTextOutput(JSON.stringify({ ok: true, ping: 'pong', time: new Date().toISOString() }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const orderId = String(data.orderId || '').trim();
    if (!orderId) {
      return ContentService
        .createTextOutput(JSON.stringify({ ok: false, error: 'Missing orderId' }))
        .setMimeType(ContentService.MimeType.JSON);
    }

    const rowValues = [
      orderId,
      data.date || '',
      data.status || '',
      data.paymentStatus || '',
      data.paymentMethod || '',
      data.totalGbp ?? 0,
      data.shippingFeeGbp ?? 0,
      data.customerName || '',
      data.phoneMasked || '••••••••••',
      data.emailMasked || '••••••••••',
      data.addressMasked || '',
      data.postcodeMasked || '',
      data.items || '',
      data.trackingNumber || '',
      data.trackingUrl || '',
      data.loyaltyPointsUnlocked ? 'YES' : 'NO',
      data.loyaltyPointsAwarded ?? 0,
      data.updatedAt || new Date().toISOString()
    ];

    // Upsert by Order ID (Column A) to prevent duplicates
    const lastRow = sheet.getLastRow();
    let existingRowIndex = -1;
    if (lastRow >= 2) {
      const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
      for (let i = 0; i < ids.length; i++) {
        if (String(ids[i][0]).trim().toUpperCase() === orderId.toUpperCase()) {
          existingRowIndex = i + 2;
          break;
        }
      }
    }

    if (existingRowIndex !== -1) {
      sheet.getRange(existingRowIndex, 1, 1, rowValues.length).setValues([rowValues]);
    } else {
      sheet.appendRow(rowValues);
    }

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true, orderId: orderId, updated: existingRowIndex !== -1 }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}`;

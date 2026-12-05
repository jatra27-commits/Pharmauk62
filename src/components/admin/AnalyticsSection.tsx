import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  PoundSterling,
  ShoppingBag,
  CheckCircle2,
  Truck,
  EyeOff,
  Building2,
  FileSpreadsheet,
  Copy,
  Check,
  Send,
  Save,
  Code2,
  SlidersHorizontal,
  AlertCircle
} from 'lucide-react';
import { OrderRecord, MedicineProduct, StoreSettings } from '../../types';
import { saveStoreSettingsToFirestore, logAdminActivity } from '../../lib/firestoreService';
import {
  GOOGLE_APPS_SCRIPT_TEMPLATE,
  testGoogleSheetsWebhook,
  validateAppsScriptUrl
} from '../../utils/googleSheetsSync';

interface AnalyticsSectionProps {
  orders: OrderRecord[];
  products: MedicineProduct[];
  settings?: StoreSettings;
  onSettingsUpdated?: (updated: StoreSettings) => void;
  onOpenSettings?: () => void;
}

export const AnalyticsSection: React.FC<AnalyticsSectionProps> = ({
  orders,
  products,
  settings,
  onSettingsUpdated,
  onOpenSettings
}) => {
  // Compute metrics strictly from real Firestore orders
  const totalOrders = orders.length;
  const validOrders = orders.filter(
    (o) => o.status !== 'Cancelled' && o.paymentStatus !== 'Failed'
  );
  const totalRevenue = validOrders.reduce((acc, o) => acc + (o.total || 0), 0);
  const averageOrderValue = validOrders.length > 0 ? totalRevenue / validOrders.length : 0;

  // UK Fulfillment Performance
  const deliveredCount = orders.filter((o) => o.status === 'Delivered').length;
  const dispatchedCount = orders.filter(
    (o) => o.status === 'Dispatched (Royal Mail Tracked)' || o.status === 'Out for Delivery'
  ).length;
  const verifiedOrConfirmedCount = orders.filter(
    (o) => o.status === 'Payment Verified' || o.status === 'Confirmed' || o.status === 'Dispensary Packaging'
  ).length;
  const pendingCount = orders.filter(
    (o) => o.status === 'Order Placed & Pending Payment' || o.paymentStatus === 'Pending Verification'
  ).length;
  const cancelledCount = orders.filter(
    (o) => o.status === 'Cancelled' || o.paymentStatus === 'Failed'
  ).length;
  const fulfillmentRate =
    validOrders.length > 0
      ? Math.round(((deliveredCount + dispatchedCount) / validOrders.length) * 100)
      : 0;

  // Local editable state for Store Visibility, Bank Details, Delivery Terms & Google Sheets Sync
  const [hideProductPrices, setHideProductPrices] = useState(Boolean(settings?.hideProductPrices));
  const [hideStockCounts, setHideStockCounts] = useState(Boolean(settings?.hideStockCounts));
  const [showBankTransferDetails, setShowBankTransferDetails] = useState(
    settings?.showBankTransferDetails !== false
  );
  const [tracked24Fee, setTracked24Fee] = useState<number>(
    settings?.tracked24Fee ?? settings?.shippingTracked24Fee ?? 12.0
  );
  const [freeShippingThreshold, setFreeShippingThreshold] = useState<number>(
    settings?.freeShippingThreshold ?? 60.0
  );
  const [deliveryTermsText, setDeliveryTermsText] = useState<string>(
    settings?.deliveryTermsText ||
      'Royal Mail Tracked 24 Express next-day UK delivery in 100% plain discreet packaging. Dispatched within 2–4 hours of payment verification.'
  );
  const [webhookUrl, setWebhookUrl] = useState<string>(settings?.googleSheetsWebhookUrl || '');
  const [autoSync, setAutoSync] = useState<boolean>(Boolean(settings?.googleSheetsAutoSync));

  const [isSaving, setIsSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [isTestingWebhook, setIsTestingWebhook] = useState(false);
  const [webhookNotice, setWebhookNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [showScript, setShowScript] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);

  useEffect(() => {
    if (!settings) return;
    setHideProductPrices(Boolean(settings.hideProductPrices));
    setHideStockCounts(Boolean(settings.hideStockCounts));
    setShowBankTransferDetails(settings.showBankTransferDetails !== false);
    setTracked24Fee(settings.tracked24Fee ?? settings.shippingTracked24Fee ?? 12.0);
    setFreeShippingThreshold(settings.freeShippingThreshold ?? 60.0);
    if (settings.deliveryTermsText !== undefined) {
      setDeliveryTermsText(settings.deliveryTermsText);
    }
    setWebhookUrl(settings.googleSheetsWebhookUrl || '');
    setAutoSync(Boolean(settings.googleSheetsAutoSync));
  }, [settings]);

  const handleSaveControls = async () => {
    if (!settings) return;
    const trimmedUrl = webhookUrl.trim();
    if (trimmedUrl) {
      const check = validateAppsScriptUrl(trimmedUrl);
      if (!check.valid) {
        setSaveNotice({ ok: false, text: check.reason || 'Invalid Google Apps Script URL.' });
        return;
      }
    }

    setIsSaving(true);
    setSaveNotice(null);

    const updated: StoreSettings = {
      ...settings,
      hideProductPrices,
      hideStockCounts,
      showBankTransferDetails,
      tracked24Fee: Number(tracked24Fee) || 0,
      shippingTracked24Fee: Number(tracked24Fee) || 0,
      freeShippingThreshold: Number(freeShippingThreshold) || 0,
      deliveryTermsText: deliveryTermsText.trim(),
      googleSheetsWebhookUrl: trimmedUrl,
      googleSheetsAutoSync: autoSync
    };

    const ok = await saveStoreSettingsToFirestore(updated);
    if (ok) {
      await logAdminActivity(
        'Updated Store Visibility & Sync Controls',
        'Settings',
        'Analytics Control Panel',
        `HidePrices=${hideProductPrices}, HideStock=${hideStockCounts}, BankDetails=${showBankTransferDetails}, DeliveryFee=£${Number(tracked24Fee).toFixed(2)}`
      );
      if (onSettingsUpdated) onSettingsUpdated(updated);
      setSaveNotice({ ok: true, text: 'Live storefront controls & Google Sheets settings saved to cloud.' });
    } else {
      setSaveNotice({ ok: false, text: 'Failed to save settings to Firestore.' });
    }
    setIsSaving(false);
  };

  const handleTestWebhook = async () => {
    setIsTestingWebhook(true);
    setWebhookNotice(null);
    const res = await testGoogleSheetsWebhook(webhookUrl);
    setWebhookNotice({ ok: res.ok, text: res.message });
    setIsTestingWebhook(false);
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_TEMPLATE);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  // Status breakdown
  const statusCounts: { [status: string]: number } = {};
  orders.forEach((o) => {
    const s = o.status || 'Pending';
    statusCounts[s] = (statusCounts[s] || 0) + 1;
  });

  // Top selling products aggregated from actual order items
  const productSalesMap: { [prodName: string]: { count: number; revenue: number } } = {};
  orders.forEach((o) => {
    if (o.status === 'Cancelled' || o.paymentStatus === 'Failed') return;
    o.items?.forEach((it) => {
      const name = it.product?.name || 'Unknown Product';
      const qty = it.quantity || 1;
      const price = (it.selectedPack?.price || it.product?.basePrice || 0) * qty;
      if (!productSalesMap[name]) productSalesMap[name] = { count: 0, revenue: 0 };
      productSalesMap[name].count += qty;
      productSalesMap[name].revenue += price;
    });
  });

  const topProducts = Object.entries(productSalesMap)
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#021811] border border-emerald-800/40 rounded-2xl p-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-white font-serif-heading">
              Analytics &amp; Live Store Controls
            </h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-600/40 font-semibold font-mono">
              {products.length} Active SKUs
            </span>
          </div>
          <p className="text-xs text-emerald-400/80 mt-1">
            Revenue, UK fulfillment performance, display visibility toggles, bank transfer mode, delivery terms, and Google Sheets sync.
          </p>
        </div>
        {onOpenSettings && (
          <button
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#03261a] hover:bg-[#053625] text-emerald-300 hover:text-white border border-emerald-700/60 text-xs font-semibold cursor-pointer shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Full Store Settings &amp; 2FA</span>
          </button>
        )}
      </div>

      {/* Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-[#032318] to-[#01140e] border border-emerald-700/60 rounded-2xl p-5">
          <div className="flex items-center justify-between text-emerald-400 mb-2">
            <span className="text-xs font-semibold">Total Revenue</span>
            <PoundSterling className="w-5 h-5 text-emerald-300" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-white font-mono">
            £{totalRevenue.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <p className="text-[11px] text-emerald-400/70 mt-1">
            Across {validOrders.length} valid order{validOrders.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="bg-[#021811] border border-emerald-800/40 rounded-2xl p-5">
          <div className="flex items-center justify-between text-emerald-400 mb-2">
            <span className="text-xs font-semibold">Total Orders</span>
            <ShoppingBag className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-white font-mono">{totalOrders}</div>
          <p className="text-[11px] text-emerald-400/70 mt-1">
            {pendingCount} pending • {cancelledCount} cancelled
          </p>
        </div>

        <div className="bg-[#021811] border border-emerald-800/40 rounded-2xl p-5">
          <div className="flex items-center justify-between text-emerald-400 mb-2">
            <span className="text-xs font-semibold">Avg Order Value (AOV)</span>
            <TrendingUp className="w-5 h-5 text-teal-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-white font-mono">
            £{averageOrderValue.toFixed(2)}
          </div>
          <p className="text-[11px] text-emerald-400/70 mt-1">Average UK patient spend</p>
        </div>

        <div className="bg-[#021811] border border-emerald-800/40 rounded-2xl p-5">
          <div className="flex items-center justify-between text-emerald-400 mb-2">
            <span className="text-xs font-semibold">UK Fulfillment Rate</span>
            <Truck className="w-5 h-5 text-cyan-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-bold text-cyan-300 font-mono">
            {fulfillmentRate}%
          </div>
          <p className="text-[11px] text-emerald-400/70 mt-1">
            {deliveredCount} delivered • {dispatchedCount} in transit
          </p>
        </div>
      </div>

      {/* UK Fulfillment Breakdown & Top Products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#021811] border border-emerald-800/40 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">UK Order Fulfillment Performance</h3>
            <span className="text-xs text-emerald-400 font-mono">{totalOrders} Total</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
            <div className="p-2.5 rounded-xl bg-[#01140e] border border-emerald-900/60">
              <div className="text-lg font-mono font-bold text-amber-300">{pendingCount}</div>
              <div className="text-[10px] text-emerald-400/80">Pending</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#01140e] border border-emerald-900/60">
              <div className="text-lg font-mono font-bold text-teal-300">{verifiedOrConfirmedCount}</div>
              <div className="text-[10px] text-emerald-400/80">Verified/Proc.</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#01140e] border border-emerald-900/60">
              <div className="text-lg font-mono font-bold text-cyan-300">{dispatchedCount}</div>
              <div className="text-[10px] text-emerald-400/80">Dispatched</div>
            </div>
            <div className="p-2.5 rounded-xl bg-[#01140e] border border-emerald-900/60">
              <div className="text-lg font-mono font-bold text-emerald-300">{deliveredCount}</div>
              <div className="text-[10px] text-emerald-400/80">Delivered</div>
            </div>
          </div>

          {totalOrders === 0 ? (
            <div className="py-6 text-center text-xs text-emerald-500/80">
              <BarChart3 className="w-8 h-8 mx-auto mb-2 text-emerald-800" />
              No orders recorded yet.
            </div>
          ) : (
            <div className="space-y-2.5 pt-1">
              {Object.entries(statusCounts).map(([statusName, count]) => {
                const pct = Math.round((count / totalOrders) * 100);
                return (
                  <div key={statusName} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-emerald-200 font-medium">{statusName}</span>
                      <span className="font-mono text-emerald-400 font-bold">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full bg-[#01140e] rounded-full h-2 overflow-hidden border border-emerald-900/60">
                      <div
                        className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-[#021811] border border-emerald-800/40 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Top Selling Medications</h3>
            <span className="text-xs text-emerald-400">By Revenue</span>
          </div>
          {topProducts.length === 0 ? (
            <p className="text-xs text-emerald-500/80 py-8 text-center">No product sales captured yet.</p>
          ) : (
            <div className="space-y-2.5">
              {topProducts.map((p, idx) => (
                <div
                  key={p.name}
                  className="p-3 rounded-xl bg-[#01140e] border border-emerald-900/60 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-6 h-6 rounded-lg bg-emerald-950 border border-emerald-800/80 flex items-center justify-center font-mono text-xs font-bold text-emerald-300">
                      #{idx + 1}
                    </span>
                    <div>
                      <div className="text-xs font-bold text-white">{p.name}</div>
                      <div className="text-[10px] text-emerald-400/80">{p.count} packs dispensed</div>
                    </div>
                  </div>
                  <div className="font-mono font-bold text-xs text-emerald-300">
                    £{p.revenue.toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Live Storefront Controls & Google Sheets Sync */}
      {settings && (
        <div className="bg-[#021811] border border-emerald-700/50 rounded-2xl p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-emerald-800/40 pb-4">
            <div>
              <h2 className="text-base font-bold text-white font-serif-heading">
                Storefront Visibility, Checkout Mode &amp; Google Sheets Sync
              </h2>
              <p className="text-xs text-emerald-400/80 mt-0.5">
                Changes save to Firestore and reflect immediately on the live customer storefront.
              </p>
            </div>
            <button
              onClick={handleSaveControls}
              disabled={isSaving}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 text-white text-xs font-bold flex items-center gap-1.5 shadow-md cursor-pointer disabled:opacity-50 shrink-0"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Saving...' : 'Save Live Controls'}</span>
            </button>
          </div>

          {saveNotice && (
            <div
              className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
                saveNotice.ok
                  ? 'bg-emerald-950/90 border-emerald-500/60 text-emerald-300'
                  : 'bg-rose-950/90 border-rose-500/60 text-rose-300'
              }`}
            >
              {saveNotice.ok ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              )}
              <span>{saveNotice.text}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
            {/* Display & Pricing Visibility */}
            <div className="p-4 rounded-xl bg-[#01140e] border border-emerald-800/60 space-y-3">
              <div className="font-bold text-white flex items-center gap-2">
                <EyeOff className="w-4 h-4 text-emerald-400" />
                <span>Display &amp; Pricing Visibility</span>
              </div>
              <label className="flex items-center justify-between p-2.5 rounded-lg bg-[#021811] border border-emerald-900/60 cursor-pointer">
                <div>
                  <div className="font-semibold text-white">Hide Product Prices</div>
                  <div className="text-[10px] text-emerald-400/75">
                    Hide £ prices on public product cards &amp; quick views
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={hideProductPrices}
                  onChange={(e) => setHideProductPrices(e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-500 cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between p-2.5 rounded-lg bg-[#021811] border border-emerald-900/60 cursor-pointer">
                <div>
                  <div className="font-semibold text-white">Hide Stock Counts</div>
                  <div className="text-[10px] text-emerald-400/75">
                    Hide numeric unit counts on the public storefront
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={hideStockCounts}
                  onChange={(e) => setHideStockCounts(e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-500 cursor-pointer"
                />
              </label>
            </div>

            {/* Bank Transfer Details Mode */}
            <div className="p-4 rounded-xl bg-[#01140e] border border-emerald-800/60 space-y-3">
              <div className="font-bold text-white flex items-center gap-2">
                <Building2 className="w-4 h-4 text-cyan-400" />
                <span>Bank Transfer Details Mode</span>
              </div>
              <label className="flex items-center justify-between p-2.5 rounded-lg bg-[#021811] border border-emerald-900/60 cursor-pointer">
                <div>
                  <div className="font-semibold text-white">
                    {showBankTransferDetails ? 'ON — Show Direct Bank Account Info' : 'OFF — Private WhatsApp / Telegram Mode'}
                  </div>
                  <div className="text-[10px] text-emerald-400/75">
                    When OFF, bank details are hidden at checkout and customers confirm privately via WhatsApp/Telegram.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={showBankTransferDetails}
                  onChange={(e) => setShowBankTransferDetails(e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-500 cursor-pointer"
                />
              </label>
            </div>

            {/* UK Delivery Charges & Terms */}
            <div className="p-4 rounded-xl bg-[#01140e] border border-emerald-800/60 space-y-3">
              <div className="font-bold text-white flex items-center gap-2">
                <Truck className="w-4 h-4 text-emerald-400" />
                <span>UK Delivery Charges &amp; Terms</span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-emerald-300 font-medium mb-1">
                    Tracked 24 Fee (£)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={tracked24Fee}
                    onChange={(e) => setTracked24Fee(parseFloat(e.target.value) || 0)}
                    className="w-full bg-[#021811] border border-emerald-700 rounded-lg p-2 text-white font-mono focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-emerald-300 font-medium mb-1">
                    Free Shipping Over (£)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={freeShippingThreshold}
                    onChange={(e) => setFreeShippingThreshold(parseFloat(e.target.value) || 0)}
                    className="w-full bg-[#021811] border border-emerald-700 rounded-lg p-2 text-white font-mono focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] text-emerald-300 font-medium mb-1">
                  Delivery Terms Text (Shown at Checkout)
                </label>
                <textarea
                  rows={2}
                  value={deliveryTermsText}
                  onChange={(e) => setDeliveryTermsText(e.target.value)}
                  className="w-full bg-[#021811] border border-emerald-700 rounded-lg p-2 text-white text-xs focus:outline-none"
                />
              </div>
            </div>

            {/* Google Sheets Real-Time Sync */}
            <div className="p-4 rounded-xl bg-[#01140e] border border-emerald-800/60 space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-bold text-white flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                  <span>Google Sheets Sync (No Duplicates)</span>
                </div>
                <label className="flex items-center gap-1.5 text-[11px] text-emerald-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoSync}
                    onChange={(e) => setAutoSync(e.target.checked)}
                    className="w-3.5 h-3.5 rounded text-emerald-500"
                  />
                  <span>Auto-Sync</span>
                </label>
              </div>
              <input
                type="url"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
                placeholder="https://script.google.com/macros/s/.../exec"
                className="w-full bg-[#021811] border border-emerald-700 rounded-lg p-2 text-white font-mono text-[11px] focus:outline-none focus:border-emerald-400"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleTestWebhook}
                  disabled={isTestingWebhook || !webhookUrl.trim()}
                  className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-[11px] flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                >
                  <Send className="w-3 h-3" />
                  <span>{isTestingWebhook ? 'Testing...' : 'Test Webhook'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowScript(!showScript)}
                  className="px-3 py-1.5 rounded-lg bg-[#03261a] hover:bg-[#053625] text-emerald-300 border border-emerald-700/60 font-semibold text-[11px] flex items-center gap-1.5 cursor-pointer"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>{showScript ? 'Hide Apps Script' : 'View Apps Script Code'}</span>
                </button>
              </div>
              {webhookNotice && (
                <p className={`text-[11px] ${webhookNotice.ok ? 'text-emerald-300' : 'text-rose-300'}`}>
                  {webhookNotice.text}
                </p>
              )}
            </div>
          </div>

          {showScript && (
            <div className="rounded-xl bg-[#010b08] border border-emerald-800/60 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-emerald-300 font-bold">
                  Google Apps Script — Deduplicated Upsert (doPost)
                </span>
                <button
                  type="button"
                  onClick={handleCopyScript}
                  className="px-2.5 py-1 rounded-lg bg-emerald-800/60 hover:bg-emerald-700 text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  {copiedScript ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedScript ? 'Copied!' : 'Copy Code'}</span>
                </button>
              </div>
              <pre className="text-[10px] font-mono text-emerald-200/90 overflow-x-auto max-h-56 custom-scrollbar p-2 bg-black/40 rounded-lg">
                {GOOGLE_APPS_SCRIPT_TEMPLATE}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

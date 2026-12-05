import React, { useState, useEffect } from 'react';
import {
  SlidersHorizontal,
  ShieldCheck,
  Truck,
  CreditCard,
  Lock,
  Send,
  Database,
  Save,
  CheckCircle2,
  AlertCircle,
  FileText,
  Clock,
  RefreshCw,
  Phone,
  Mail,
  MapPin,
  Smartphone,
  EyeOff,
  FileSpreadsheet,
  Copy,
  Check,
  Code2,
  KeyRound,
  Plus,
  Trash2,
  Edit3,
  Eye,
  Building,
  Link2,
  Star
} from 'lucide-react';
import QRCode from 'qrcode';
import { StoreSettings, AuditLogEntry, BankAccountInfo } from '../../types';
import {
  saveStoreSettingsToFirestore,
  getAuditLogsFromFirestore,
  logAdminActivity,
  listenToAuditLogsFromFirestore,
  seedInitialFirestoreData,
  normalizeAdminSlug
} from '../../lib/firestoreService';
import { detectTelegramChatIds, TelegramDetectedChat, testTelegramBotConfig, verifyTelegramBotToken } from '../../lib/telegramService';
import { generateBase32Secret, buildOtpAuthUri, verifyTotpCode } from '../../utils/totp';
import {
  GOOGLE_APPS_SCRIPT_TEMPLATE,
  testGoogleSheetsWebhook,
  validateAppsScriptUrl
} from '../../utils/googleSheetsSync';

interface SettingsSectionProps {
  settings: StoreSettings;
  onSettingsUpdated: (newSettings: StoreSettings) => void;
  onRefreshData: () => void;
}

export const SettingsSection: React.FC<SettingsSectionProps> = ({
  settings,
  onSettingsUpdated,
  onRefreshData
}) => {
  // Store form state
  const [storeName, setStoreName] = useState(settings.storeName || 'PureSleep Dispensary UK');
  const [licenseNumber, setLicenseNumber] = useState(settings.licenseNumber || 'GPhC #9012384');
  const [contactEmail, setContactEmail] = useState(settings.contactEmail || 'dispensary@puresleep.co.uk');
  const [contactPhone, setContactPhone] = useState(settings.contactPhone || '+44 7877 180391');
  const [whatsappNumber, setWhatsappNumber] = useState(settings.whatsappNumber || '+44 7877 180391');
  const [physicalAddress, setPhysicalAddress] = useState(settings.physicalAddress || 'Harley Street Medical Quarter, London W1G 9QD');

  // Delivery settings
  const [shippingTracked48Fee, setShippingTracked48Fee] = useState<number>(settings.shippingTracked48Fee ?? 2.99);
  const [shippingTracked24Fee, setShippingTracked24Fee] = useState<number>(settings.shippingTracked24Fee ?? 4.99);
  const [shippingSpecialDeliveryFee, setShippingSpecialDeliveryFee] = useState<number>(settings.shippingSpecialDeliveryFee ?? 8.99);
  const [freeShippingThreshold, setFreeShippingThreshold] = useState<number>(settings.freeShippingThreshold ?? 40.0);

  // Payment settings & Multi-Bank Accounts (live Firebase list)
  const buildInitialBankAccounts = (s: StoreSettings): BankAccountInfo[] => {
    if (Array.isArray(s.bankAccounts) && s.bankAccounts.length > 0) {
      return s.bankAccounts;
    }
    if (s.bankName || s.accountNumber || s.sortCode || s.accountName) {
      return [
        {
          id: 'bank-primary-1',
          label: 'Primary UK Account',
          bankName: s.bankName || '',
          accountName: s.accountName || '',
          sortCode: s.sortCode || '',
          accountNumber: s.accountNumber || '',
          active: true,
          isPrimary: true
        }
      ];
    }
    return [];
  };

  const [bankAccounts, setBankAccounts] = useState<BankAccountInfo[]>(() => buildInitialBankAccounts(settings));
  const [editingBankId, setEditingBankId] = useState<string | null>(null);
  const [showBankForm, setShowBankForm] = useState(false);
  const [bankLabelInput, setBankLabelInput] = useState('');
  const [bankNameInput, setBankNameInput] = useState('');
  const [accountNameInput, setAccountNameInput] = useState('');
  const [sortCodeInput, setSortCodeInput] = useState('');
  const [accountNumberInput, setAccountNumberInput] = useState('');
  const [ibanInput, setIbanInput] = useState('');
  const [referenceNoteInput, setReferenceNoteInput] = useState('');
  const [bankActiveInput, setBankActiveInput] = useState(true);
  const [bankPrimaryInput, setBankPrimaryInput] = useState(true);
  const [bankStatusMsg, setBankStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [cryptoUsdtWallet, setCryptoUsdtWallet] = useState(settings.cryptoUsdtWallet || settings.cryptoUsdtTrc20 || '');
  const [cryptoBtcWallet, setCryptoBtcWallet] = useState(settings.cryptoBtcWallet || settings.cryptoBtcAddress || '');

  // Telegram Bot Auto-Order Notification Controls (live Firebase)
  const [notifyOnNewOrder, setNotifyOnNewOrder] = useState(settings.notifyOnNewOrder !== false);
  const [telegramBotToken, setTelegramBotToken] = useState(settings.telegramBotToken || '');
  const [showBotToken, setShowBotToken] = useState(false);
  const [telegramChatId, setTelegramChatId] = useState(settings.telegramChatId || '');
  const [telegramBotUsername, setTelegramBotUsername] = useState(settings.telegramBotUsername || '');
  const [telegramHeaderText, setTelegramHeaderText] = useState(
    settings.telegramHeaderText || 'NEW UK PHARMACY ORDER RECEIVED'
  );
  const [isVerifyingBot, setIsVerifyingBot] = useState(false);

  // Delivery terms
  const [deliveryTermsText, setDeliveryTermsText] = useState(
    settings.deliveryTermsText ||
      'Royal Mail Tracked 24 Express next-day UK delivery in 100% plain discreet packaging. Dispatched within 2–4 hours of payment verification.'
  );

  // Display & Pricing Visibility + Bank Transfer mode
  const [hideProductPrices, setHideProductPrices] = useState(Boolean(settings.hideProductPrices));
  const [hideStockCounts, setHideStockCounts] = useState(Boolean(settings.hideStockCounts));
  const [showBankTransferDetails, setShowBankTransferDetails] = useState(
    settings.showBankTransferDetails !== false
  );

  // Google Sheets Sync
  const [googleSheetsWebhookUrl, setGoogleSheetsWebhookUrl] = useState(settings.googleSheetsWebhookUrl || '');
  const [googleSheetsAutoSync, setGoogleSheetsAutoSync] = useState(Boolean(settings.googleSheetsAutoSync));
  const [isTestingSheets, setIsTestingSheets] = useState(false);
  const [sheetsStatus, setSheetsStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [showAppsScript, setShowAppsScript] = useState(false);
  const [copiedScript, setCopiedScript] = useState(false);

  // Custom Secret Admin Login URL Slug (e.g. domain/safinu3)
  const [adminSecretSlug, setAdminSecretSlug] = useState(normalizeAdminSlug(settings.adminSecretSlug));
  const [copiedAdminUrl, setCopiedAdminUrl] = useState(false);

  // Security PIN & Google Authenticator (2FA)
  const [currentPin, setCurrentPin] = useState(settings.adminPin || '2026');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  const [twoFactorEnabled, setTwoFactorEnabled] = useState(Boolean(settings.twoFactorEnabled));
  const [twoFactorSecret, setTwoFactorSecret] = useState(settings.twoFactorSecret || '');
  const [pendingSecret, setPendingSecret] = useState<string | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [verifyCodeInput, setVerifyCodeInput] = useState('');
  const [twoFaStatus, setTwoFaStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);

  // Saving states
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  // Telegram Test State
  const [isTestingTelegram, setIsTestingTelegram] = useState(false);
  const [isDetectingChat, setIsDetectingChat] = useState(false);
  const [detectedChats, setDetectedChats] = useState<TelegramDetectedChat[]>([]);
  const [telegramStatus, setTelegramStatus] = useState<{ ok: boolean; text: string } | null>(null);

  // Database Seed State
  const [isSeeding, setIsSeeding] = useState(false);
  const [seedStatus, setSeedStatus] = useState<string | null>(null);

  // Audit Logs
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);

  useEffect(() => {
    setIsLoadingLogs(true);
    const unsub = listenToAuditLogsFromFirestore((liveLogs) => {
      setAuditLogs(liveLogs);
      setIsLoadingLogs(false);
    });
    return () => unsub();
  }, []);

  const loadLogs = async () => {
    setIsLoadingLogs(true);
    try {
      const logs = await getAuditLogsFromFirestore();
      setAuditLogs(logs);
    } catch (e) {
      console.warn('Failed to load audit logs:', e);
    } finally {
      setIsLoadingLogs(false);
    }
  };

  // Generate client-local QR code whenever pendingSecret changes (secret never leaves the browser)
  useEffect(() => {
    if (!pendingSecret) {
      setQrDataUrl(null);
      return;
    }
    const uri = buildOtpAuthUri(pendingSecret, contactEmail || 'admin@puresleeppharma.co.uk', 'PureSleep Pharma');
    QRCode.toDataURL(uri, {
      width: 192,
      margin: 2,
      color: { dark: '#01140e', light: '#ffffff' }
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(null));
  }, [pendingSecret, contactEmail]);

  const handleStart2FASetup = () => {
    setTwoFaStatus(null);
    setVerifyCodeInput('');
    setPendingSecret(generateBase32Secret(20));
  };

  const handleConfirmEnable2FA = async () => {
    if (!pendingSecret) return;
    const valid = await verifyTotpCode(pendingSecret, verifyCodeInput);
    if (!valid) {
      setTwoFaStatus({
        ok: false,
        text: 'Incorrect 6-digit code. Scan the QR code in Google Authenticator and enter the latest code.'
      });
      return;
    }

    const updated: StoreSettings = {
      ...settings,
      twoFactorEnabled: true,
      twoFactorSecret: pendingSecret
    };
    const ok = await saveStoreSettingsToFirestore(updated);
    if (ok) {
      setTwoFactorEnabled(true);
      setTwoFactorSecret(pendingSecret);
      setPendingSecret(null);
      setVerifyCodeInput('');
      onSettingsUpdated(updated);
      setTwoFaStatus({
        ok: true,
        text: 'Google Authenticator (2FA) is now ENABLED for admin logins.'
      });
      await logAdminActivity('Enabled Google Authenticator (2FA)', 'Settings', 'Admin Security');
      loadLogs();
    }
  };

  const handleDisable2FA = async () => {
    const updated: StoreSettings = {
      ...settings,
      twoFactorEnabled: false,
      twoFactorSecret: ''
    };
    const ok = await saveStoreSettingsToFirestore(updated);
    if (ok) {
      setTwoFactorEnabled(false);
      setTwoFactorSecret('');
      setPendingSecret(null);
      onSettingsUpdated(updated);
      setTwoFaStatus({ ok: true, text: 'Google Authenticator (2FA) has been disabled.' });
      await logAdminActivity('Disabled Google Authenticator (2FA)', 'Settings', 'Admin Security');
      loadLogs();
    }
  };

  const handleTestSheetsWebhook = async () => {
    setIsTestingSheets(true);
    setSheetsStatus(null);
    const res = await testGoogleSheetsWebhook(googleSheetsWebhookUrl);
    setSheetsStatus({ ok: res.ok, text: res.message });
    setIsTestingSheets(false);
  };

  // Helper to persist bank account list immediately to Firebase (removes old data, shows new live)
  const persistBankAccountsNow = async (nextList: BankAccountInfo[], actionLabel: string) => {
    const primary = nextList.find((b) => b.isPrimary && b.active) || nextList.find((b) => b.active) || nextList[0];
    const updated: StoreSettings = {
      ...settings,
      bankAccounts: nextList,
      bankName: primary ? primary.bankName : '',
      accountName: primary ? primary.accountName : '',
      sortCode: primary ? primary.sortCode : '',
      accountNumber: primary ? primary.accountNumber : ''
    };
    const ok = await saveStoreSettingsToFirestore(updated);
    if (ok) {
      setBankAccounts(nextList);
      onSettingsUpdated(updated);
      setBankStatusMsg({ ok: true, text: `${actionLabel} — synced live to Firebase & Checkout.` });
      await logAdminActivity(actionLabel, 'Settings', 'Bank Accounts');
      loadLogs();
    } else {
      setBankStatusMsg({ ok: false, text: 'Failed to save bank account to Firebase.' });
    }
  };

  const resetBankForm = () => {
    setEditingBankId(null);
    setBankLabelInput('');
    setBankNameInput('');
    setAccountNameInput('');
    setSortCodeInput('');
    setAccountNumberInput('');
    setIbanInput('');
    setReferenceNoteInput('');
    setBankActiveInput(true);
    setBankPrimaryInput(bankAccounts.length === 0);
    setShowBankForm(false);
  };

  const handleOpenAddBank = () => {
    setBankStatusMsg(null);
    setEditingBankId(null);
    setBankLabelInput(bankAccounts.length === 0 ? 'Primary UK Account' : `Backup Account #${bankAccounts.length + 1}`);
    setBankNameInput('');
    setAccountNameInput('');
    setSortCodeInput('');
    setAccountNumberInput('');
    setIbanInput('');
    setReferenceNoteInput('Use your Order ID as payment reference');
    setBankActiveInput(true);
    setBankPrimaryInput(bankAccounts.length === 0);
    setShowBankForm(true);
  };

  const handleOpenEditBank = (acc: BankAccountInfo) => {
    setBankStatusMsg(null);
    setEditingBankId(acc.id);
    setBankLabelInput(acc.label || '');
    setBankNameInput(acc.bankName || '');
    setAccountNameInput(acc.accountName || '');
    setSortCodeInput(acc.sortCode || '');
    setAccountNumberInput(acc.accountNumber || '');
    setIbanInput(acc.iban || '');
    setReferenceNoteInput(acc.referenceNote || '');
    setBankActiveInput(acc.active !== false);
    setBankPrimaryInput(Boolean(acc.isPrimary));
    setShowBankForm(true);
  };

  const handleSaveBankAccount = async () => {
    if (!bankNameInput.trim() || !accountNameInput.trim() || !sortCodeInput.trim() || !accountNumberInput.trim()) {
      setBankStatusMsg({ ok: false, text: 'Bank Name, Account Name, Sort Code, and Account Number are required.' });
      return;
    }

    const newAcc: BankAccountInfo = {
      id: editingBankId || `bank_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      label: bankLabelInput.trim() || 'UK Bank Account',
      bankName: bankNameInput.trim(),
      accountName: accountNameInput.trim(),
      sortCode: sortCodeInput.trim(),
      accountNumber: accountNumberInput.trim(),
      iban: ibanInput.trim() || undefined,
      referenceNote: referenceNoteInput.trim() || undefined,
      active: bankActiveInput,
      isPrimary: bankPrimaryInput
    };

    let nextList: BankAccountInfo[];
    if (editingBankId) {
      nextList = bankAccounts.map((b) => (b.id === editingBankId ? newAcc : b));
    } else {
      nextList = [...bankAccounts, newAcc];
    }

    if (newAcc.isPrimary) {
      nextList = nextList.map((b) => ({ ...b, isPrimary: b.id === newAcc.id }));
    } else if (!nextList.some((b) => b.isPrimary) && nextList.length > 0) {
      nextList[0] = { ...nextList[0], isPrimary: true };
    }

    await persistBankAccountsNow(
      nextList,
      editingBankId ? `Updated bank account (${newAcc.bankName})` : `Added bank account (${newAcc.bankName})`
    );
    resetBankForm();
  };

  const handleDeleteBankAccount = async (id: string) => {
    const target = bankAccounts.find((b) => b.id === id);
    let nextList = bankAccounts.filter((b) => b.id !== id);
    if (nextList.length > 0 && !nextList.some((b) => b.isPrimary)) {
      nextList[0] = { ...nextList[0], isPrimary: true };
    }
    await persistBankAccountsNow(nextList, `Removed bank account (${target?.bankName || id})`);
  };

  const handleToggleBankActive = async (id: string) => {
    const nextList = bankAccounts.map((b) => (b.id === id ? { ...b, active: !b.active } : b));
    await persistBankAccountsNow(nextList, 'Toggled bank account visibility');
  };

  const handleSetPrimaryBank = async (id: string) => {
    const nextList = bankAccounts.map((b) => ({ ...b, isPrimary: b.id === id }));
    await persistBankAccountsNow(nextList, 'Changed primary bank account');
  };

  const handleSaveAllSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccessMsg(null);
    setPinError(null);

    // Validate PIN update if attempted (4 to 8 numeric digits)
    let effectivePin = currentPin;
    if (newPin.trim()) {
      if (!/^\d{4,8}$/.test(newPin.trim())) {
        setPinError('New passcode must be 4 to 8 numeric digits.');
        setIsSaving(false);
        return;
      }
      if (newPin.trim() !== confirmPin.trim()) {
        setPinError('New passcode and confirmation passcode do not match.');
        setIsSaving(false);
        return;
      }
      effectivePin = newPin.trim();
    }

    const cleanedSlug = adminSecretSlug.trim().replace(/^\/+|\/+$/g, '');
    if (!/^[a-zA-Z0-9_-]{3,40}$/.test(cleanedSlug)) {
      setPinError('Secret Admin Login Path must be 3–40 letters, numbers, dashes, or underscores (e.g. safinu3).');
      setIsSaving(false);
      return;
    }
    const normalizedSlug = normalizeAdminSlug(cleanedSlug);

    const trimmedWebhook = googleSheetsWebhookUrl.trim();
    if (trimmedWebhook) {
      const check = validateAppsScriptUrl(trimmedWebhook);
      if (!check.valid) {
        setPinError(`Google Sheets Sync URL error: ${check.reason}`);
        setIsSaving(false);
        return;
      }
    }

    const trimmedTgToken = telegramBotToken.trim();
    if (trimmedTgToken && !/^\d{5,15}:[A-Za-z0-9_-]{20,60}$/.test(trimmedTgToken)) {
      setPinError('Telegram Bot Token format looks invalid. Paste the full token from @BotFather.');
      setIsSaving(false);
      return;
    }

    const trimmedTgChat = telegramChatId.trim();
    if (trimmedTgChat && !/^-?\d{5,20}$|^@[A-Za-z0-9_]{5,32}$/.test(trimmedTgChat)) {
      setPinError('Telegram Chat ID must be numeric (e.g. 123456789 or -100...) or @channel_username.');
      setIsSaving(false);
      return;
    }

    const primaryBank =
      bankAccounts.find((b) => b.isPrimary && b.active) ||
      bankAccounts.find((b) => b.active) ||
      bankAccounts[0];

    const updated: StoreSettings = {
      ...settings,
      storeName: storeName.trim(),
      licenseNumber: licenseNumber.trim(),
      contactEmail: contactEmail.trim(),
      contactPhone: contactPhone.trim(),
      whatsappNumber: whatsappNumber.trim(),
      physicalAddress: physicalAddress.trim(),
      tracked48Fee: Number(shippingTracked48Fee) || 0,
      shippingTracked48Fee: Number(shippingTracked48Fee) || 0,
      tracked24Fee: Number(shippingTracked24Fee) || 0,
      shippingTracked24Fee: Number(shippingTracked24Fee) || 0,
      specialDeliveryFee: Number(shippingSpecialDeliveryFee) || 0,
      shippingSpecialDeliveryFee: Number(shippingSpecialDeliveryFee) || 0,
      freeShippingThreshold: Number(freeShippingThreshold) || 0,
      deliveryTermsText: deliveryTermsText.trim(),
      bankAccounts,
      bankName: primaryBank ? primaryBank.bankName : '',
      accountName: primaryBank ? primaryBank.accountName : '',
      sortCode: primaryBank ? primaryBank.sortCode : '',
      accountNumber: primaryBank ? primaryBank.accountNumber : '',
      cryptoUsdtWallet: cryptoUsdtWallet.trim(),
      cryptoUsdtTrc20: cryptoUsdtWallet.trim(),
      cryptoBtcWallet: cryptoBtcWallet.trim(),
      cryptoBtcAddress: cryptoBtcWallet.trim(),
      telegramBotToken: trimmedTgToken,
      telegramBotUsername: telegramBotUsername.trim().replace(/^@/, ''),
      telegramChatId: trimmedTgChat,
      telegramHeaderText: telegramHeaderText.trim() || 'NEW UK PHARMACY ORDER RECEIVED',
      notifyOnNewOrder,
      adminPin: effectivePin,
      adminSecretSlug: normalizedSlug,
      twoFactorEnabled,
      twoFactorSecret,
      hideProductPrices,
      hideStockCounts,
      showBankTransferDetails,
      googleSheetsWebhookUrl: trimmedWebhook,
      googleSheetsAutoSync
    };

    try {
      await saveStoreSettingsToFirestore(updated);
      onSettingsUpdated(updated);
      setAdminSecretSlug(normalizedSlug);
      setCurrentPin(effectivePin);
      setNewPin('');
      setConfirmPin('');
      // Keep the browser URL synchronized with the new secret admin path
      try {
        window.history.replaceState({}, '', `/${normalizedSlug}`);
      } catch {
        // Ignore history restriction
      }
      setSaveSuccessMsg(`All settings synced live to Firebase Firestore! Admin URL: /${normalizedSlug}`);
      await logAdminActivity(
        'Updated dispensary, bank, Telegram & security settings',
        'Settings',
        'Store Settings'
      );
      loadLogs();
    } catch (err) {
      console.error('Error saving settings:', err);
      setPinError('Failed to save settings to Firebase. Please retry.');
    } finally {
      setIsSaving(false);
    }
  };

  // Verify Telegram Bot Token via real server proxy
  const handleVerifyTelegramBot = async () => {
    setIsVerifyingBot(true);
    setTelegramStatus(null);
    const res = await verifyTelegramBotToken({
      botToken: telegramBotToken.trim() || undefined,
      chatId: telegramChatId.trim() || undefined
    });
    if (res.configured && res.bot) {
      if (res.bot.username) setTelegramBotUsername(res.bot.username);
      setTelegramStatus({
        ok: true,
        text: `Connected to @${res.bot.username || res.bot.first_name} (ID: ${res.bot.id}). ${
          res.chatIdConfigured ? 'Chat ID ready.' : 'Now enter your Chat ID and save.'
        }`
      });
    } else {
      setTelegramStatus({
        ok: false,
        text: res.error || 'Could not verify Bot Token. Check your token from @BotFather.'
      });
    }
    setIsVerifyingBot(false);
  };

  // Auto-detect real Telegram Chat ID from recent /start messages sent to the bot
  const handleDetectTelegramChat = async () => {
    setIsDetectingChat(true);
    setTelegramStatus(null);
    const res = await detectTelegramChatIds(telegramBotToken.trim() || undefined);
    setDetectedChats(res.chats);
    if (res.success && res.chats.length > 0) {
      setTelegramChatId(res.chats[0].id);
      setTelegramStatus({ ok: true, text: res.message });
    } else {
      setTelegramStatus({ ok: false, text: res.message });
    }
    setIsDetectingChat(false);
  };

  // Real Telegram dispatch test via server proxy
  const handleTestTelegram = async () => {
    setIsTestingTelegram(true);
    setTelegramStatus(null);
    try {
      const res = await testTelegramBotConfig({
        botToken: telegramBotToken.trim() || undefined,
        chatId: telegramChatId.trim() || undefined,
        headerText: telegramHeaderText.trim() || undefined
      });
      setTelegramStatus({ ok: res.success, text: res.message });
      if (res.success) {
        await logAdminActivity(
          'Sent live Telegram Bot order test alert',
          'Settings',
          'Telegram Bot'
        );
        loadLogs();
      }
    } catch {
      setTelegramStatus({ ok: false, text: 'Telegram test error: Check bot token and chat ID.' });
    } finally {
      setIsTestingTelegram(false);
    }
  };

  // Reseed Firestore Data
  const handleSeedDatabase = async () => {
    setIsSeeding(true);
    setSeedStatus(null);
    try {
      await seedInitialFirestoreData(true);
      setSeedStatus('Database synced: All default medications, coupons, and categories ensured in Firestore.');
      await logAdminActivity(
        'Re-seeded central Firestore pharmaceutical database',
        'Settings',
        'Database Sync'
      );
      onRefreshData();
    } catch (err) {
      setSeedStatus('Failed to sync database.');
    } finally {
      setIsSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[#021811] border border-emerald-800/40 rounded-2xl p-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-white font-serif-heading">Store & Dispensary Settings</h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-600/40 font-semibold font-mono">
              Central Config
            </span>
          </div>
          <p className="text-xs text-emerald-400/80 mt-1">
            Configure clinical practice profile, Royal Mail delivery fees, payment accounts, security access PIN, and audit logs.
          </p>
        </div>
      </div>

      {saveSuccessMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-950 border border-emerald-500 text-emerald-300 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{saveSuccessMsg}</span>
        </div>
      )}

      {pinError && (
        <div className="p-3.5 rounded-xl bg-rose-950 border border-rose-500 text-rose-300 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{pinError}</span>
        </div>
      )}

      <form onSubmit={handleSaveAllSettings} className="space-y-6">
        {/* Section 1: Store & License Profile */}
        <div className="bg-[#021811] border border-emerald-800/40 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-white font-bold text-sm border-b border-emerald-900/60 pb-3">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Dispensary Identity & General Pharmaceutical Council (GPhC)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-emerald-300 mb-1">Dispensary Trading Name:</label>
              <input
                type="text"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                className="w-full bg-[#01140e] border border-emerald-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div>
              <label className="block font-semibold text-emerald-300 mb-1">GPhC License Registration #:</label>
              <input
                type="text"
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                className="w-full bg-[#01140e] border border-emerald-700 rounded-xl p-2.5 text-white font-mono focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div>
              <label className="block font-semibold text-emerald-300 mb-1">Clinical Support Email:</label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full bg-[#01140e] border border-emerald-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div>
              <label className="block font-semibold text-emerald-300 mb-1">Prescription Hotline Phone:</label>
              <input
                type="text"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="w-full bg-[#01140e] border border-emerald-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-emerald-300 mb-1">Physical Dispensary Address:</label>
              <input
                type="text"
                value={physicalAddress}
                onChange={(e) => setPhysicalAddress(e.target.value)}
                className="w-full bg-[#01140e] border border-emerald-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-400"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Delivery & Shipping Rates */}
        <div className="bg-[#021811] border border-emerald-800/40 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-white font-bold text-sm border-b border-emerald-900/60 pb-3">
            <Truck className="w-4 h-4 text-cyan-400" />
            <span>Royal Mail Shipping Methods & Thresholds</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-emerald-300 mb-1">Tracked 48 (£):</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={shippingTracked48Fee}
                onChange={(e) => setShippingTracked48Fee(parseFloat(e.target.value) || 0)}
                className="w-full bg-[#01140e] border border-emerald-700 rounded-xl p-2.5 text-white font-mono focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div>
              <label className="block font-semibold text-emerald-300 mb-1">Tracked 24 Express (£):</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={shippingTracked24Fee}
                onChange={(e) => setShippingTracked24Fee(parseFloat(e.target.value) || 0)}
                className="w-full bg-[#01140e] border border-emerald-700 rounded-xl p-2.5 text-white font-mono focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div>
              <label className="block font-semibold text-emerald-300 mb-1">Special Delivery by 1pm (£):</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={shippingSpecialDeliveryFee}
                onChange={(e) => setShippingSpecialDeliveryFee(parseFloat(e.target.value) || 0)}
                className="w-full bg-[#01140e] border border-emerald-700 rounded-xl p-2.5 text-white font-mono focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div>
              <label className="block font-semibold text-emerald-300 mb-1">Free Delivery Spend (&ge;£):</label>
              <input
                type="number"
                step="1"
                min="0"
                value={freeShippingThreshold}
                onChange={(e) => setFreeShippingThreshold(parseFloat(e.target.value) || 0)}
                className="w-full bg-[#01140e] border border-emerald-700 rounded-xl p-2.5 text-white font-mono focus:outline-none focus:border-emerald-400"
              />
            </div>
          </div>

          <div className="text-xs">
            <label className="block font-semibold text-emerald-300 mb-1">
              UK Delivery Terms &amp; Dispatch Text (Displayed at Checkout):
            </label>
            <textarea
              rows={2}
              value={deliveryTermsText}
              onChange={(e) => setDeliveryTermsText(e.target.value)}
              className="w-full bg-[#01140e] border border-emerald-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-400"
            />
          </div>
        </div>

        {/* Section 2B: Display & Pricing Visibility + Bank Transfer Mode */}
        <div className="bg-[#021811] border border-emerald-800/40 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-white font-bold text-sm border-b border-emerald-900/60 pb-3">
            <EyeOff className="w-4 h-4 text-emerald-400" />
            <span>Display &amp; Pricing Visibility / Checkout Mode</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <label className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-[#01140e] border border-emerald-800/60 cursor-pointer">
              <div>
                <div className="font-bold text-white">Hide Product Prices</div>
                <div className="text-[11px] text-emerald-400/75 mt-0.5">
                  Hide £ prices on public product cards &amp; quick view.
                </div>
              </div>
              <input
                type="checkbox"
                checked={hideProductPrices}
                onChange={(e) => setHideProductPrices(e.target.checked)}
                className="w-4 h-4 mt-0.5 rounded text-emerald-500 cursor-pointer shrink-0"
              />
            </label>

            <label className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-[#01140e] border border-emerald-800/60 cursor-pointer">
              <div>
                <div className="font-bold text-white">Hide Stock Counts</div>
                <div className="text-[11px] text-emerald-400/75 mt-0.5">
                  Hide numeric stock quantities on the public store.
                </div>
              </div>
              <input
                type="checkbox"
                checked={hideStockCounts}
                onChange={(e) => setHideStockCounts(e.target.checked)}
                className="w-4 h-4 mt-0.5 rounded text-emerald-500 cursor-pointer shrink-0"
              />
            </label>

            <label className="flex items-start justify-between gap-3 p-3.5 rounded-xl bg-[#01140e] border border-cyan-800/60 cursor-pointer">
              <div>
                <div className="font-bold text-white">Bank Transfer Details</div>
                <div className="text-[11px] text-emerald-400/75 mt-0.5">
                  ON = show direct bank info. OFF = private WhatsApp / Telegram mode.
                </div>
              </div>
              <input
                type="checkbox"
                checked={showBankTransferDetails}
                onChange={(e) => setShowBankTransferDetails(e.target.checked)}
                className="w-4 h-4 mt-0.5 rounded text-cyan-500 cursor-pointer shrink-0"
              />
            </label>
          </div>
        </div>

        {/* Section 3: Bank Transfer Accounts (Add / Edit / Delete Live in Firebase) & Crypto */}
        <div className="bg-[#021811] border border-emerald-800/40 rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-emerald-900/60 pb-3">
            <div className="flex items-center gap-2 text-white font-bold text-sm">
              <Building className="w-4 h-4 text-teal-400" />
              <span>UK Bank Accounts (Live Checkout Info)</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700/60">
                {bankAccounts.length} Saved
              </span>
            </div>
            <button
              type="button"
              onClick={handleOpenAddBank}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Bank Info</span>
            </button>
          </div>

          <p className="text-xs text-emerald-400/80">
            Add, edit, or delete UK bank accounts directly in Firebase. Removing or updating a bank account immediately replaces the old details on the live checkout page.
          </p>

          {bankStatusMsg && (
            <div
              className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 ${
                bankStatusMsg.ok
                  ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300'
                  : 'bg-rose-950/80 border-rose-500/50 text-rose-300'
              }`}
            >
              {bankStatusMsg.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
              <span>{bankStatusMsg.text}</span>
            </div>
          )}

          {/* Add / Edit Bank Account Inline Form */}
          {showBankForm && (
            <div className="p-4 rounded-xl bg-[#01140e] border border-emerald-500/60 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">
                  {editingBankId ? 'Edit Bank Account' : 'Add New Bank Account'}
                </span>
                <button
                  type="button"
                  onClick={resetBankForm}
                  className="text-slate-400 hover:text-white text-[11px] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-emerald-300 mb-1">Account Label:</label>
                  <input
                    type="text"
                    value={bankLabelInput}
                    onChange={(e) => setBankLabelInput(e.target.value)}
                    placeholder="e.g. Primary Barclays UK"
                    className="w-full bg-[#021811] border border-emerald-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-emerald-300 mb-1">Bank Name *:</label>
                  <input
                    type="text"
                    value={bankNameInput}
                    onChange={(e) => setBankNameInput(e.target.value)}
                    placeholder="e.g. Barclays / Monzo / Lloyds"
                    className="w-full bg-[#021811] border border-emerald-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-emerald-300 mb-1">Account Holder Name *:</label>
                  <input
                    type="text"
                    value={accountNameInput}
                    onChange={(e) => setAccountNameInput(e.target.value)}
                    placeholder="e.g. PURE SLEEP LTD"
                    className="w-full bg-[#021811] border border-emerald-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-emerald-300 mb-1">Sort Code *:</label>
                    <input
                      type="text"
                      value={sortCodeInput}
                      onChange={(e) => setSortCodeInput(e.target.value)}
                      placeholder="20-45-78"
                      className="w-full bg-[#021811] border border-emerald-700 rounded-xl p-2.5 text-white font-mono focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-emerald-300 mb-1">Account No *:</label>
                    <input
                      type="text"
                      value={accountNumberInput}
                      onChange={(e) => setAccountNumberInput(e.target.value)}
                      placeholder="83920184"
                      className="w-full bg-[#021811] border border-emerald-700 rounded-xl p-2.5 text-white font-mono focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-emerald-300 mb-1">IBAN / BIC (Optional):</label>
                  <input
                    type="text"
                    value={ibanInput}
                    onChange={(e) => setIbanInput(e.target.value)}
                    placeholder="Optional international IBAN"
                    className="w-full bg-[#021811] border border-emerald-700 rounded-xl p-2.5 text-white font-mono focus:outline-none focus:border-emerald-400"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-emerald-300 mb-1">Customer Note (Optional):</label>
                  <input
                    type="text"
                    value={referenceNoteInput}
                    onChange={(e) => setReferenceNoteInput(e.target.value)}
                    placeholder="e.g. Put Order ID only as reference"
                    className="w-full bg-[#021811] border border-emerald-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <label className="flex items-center gap-2 text-emerald-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bankActiveInput}
                    onChange={(e) => setBankActiveInput(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-500"
                  />
                  <span>Active (Show on Checkout)</span>
                </label>
                <label className="flex items-center gap-2 text-amber-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bankPrimaryInput}
                    onChange={(e) => setBankPrimaryInput(e.target.checked)}
                    className="w-4 h-4 rounded text-amber-500"
                  />
                  <span>Set as Primary Account</span>
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={resetBankForm}
                  className="px-3 py-2 rounded-xl bg-slate-800 text-slate-300 hover:text-white font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveBankAccount}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{editingBankId ? 'Update Bank Live' : 'Save Bank Live'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Saved Bank Accounts List */}
          {bankAccounts.length === 0 ? (
            <div className="p-6 rounded-xl bg-[#01140e] border border-dashed border-emerald-800/70 text-center text-xs text-emerald-400/75">
              No bank accounts added yet. Click <strong>Add Bank Info</strong> above to add your live UK bank transfer details.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {bankAccounts.map((acc) => (
                <div
                  key={acc.id}
                  className={`p-4 rounded-xl border space-y-2 ${
                    acc.active
                      ? 'bg-[#01140e] border-emerald-700/70'
                      : 'bg-[#010e0a] border-slate-800 opacity-65'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-white">{acc.label || acc.bankName}</span>
                        {acc.isPrimary && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold flex items-center gap-0.5">
                            <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                            Primary
                          </span>
                        )}
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                            acc.active
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : 'bg-slate-800 text-slate-400 border border-slate-700'
                          }`}
                        >
                          {acc.active ? 'LIVE' : 'HIDDEN'}
                        </span>
                      </div>
                      <p className="text-[11px] text-emerald-300/80 mt-0.5">{acc.bankName}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleOpenEditBank(acc)}
                        className="p-1.5 rounded-lg bg-[#03261a] hover:bg-emerald-800 text-emerald-300 cursor-pointer"
                        title="Edit Bank Account"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteBankAccount(acc.id)}
                        className="p-1.5 rounded-lg bg-rose-950/70 hover:bg-rose-800 text-rose-300 cursor-pointer"
                        title="Delete Bank Account"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] border-t border-emerald-900/50">
                    <div>
                      <span className="text-emerald-500 block text-[10px]">Account Name</span>
                      <span className="text-white font-semibold">{acc.accountName}</span>
                    </div>
                    <div>
                      <span className="text-emerald-500 block text-[10px]">Sort Code</span>
                      <span className="text-cyan-300 font-mono font-bold">{acc.sortCode}</span>
                    </div>
                    <div>
                      <span className="text-emerald-500 block text-[10px]">Account Number</span>
                      <span className="text-cyan-300 font-mono font-bold">{acc.accountNumber}</span>
                    </div>
                    {acc.iban && (
                      <div>
                        <span className="text-emerald-500 block text-[10px]">IBAN</span>
                        <span className="text-slate-200 font-mono text-[10px] break-all">{acc.iban}</span>
                      </div>
                    )}
                  </div>
                  {acc.referenceNote && (
                    <p className="text-[10px] text-slate-400 italic">{acc.referenceNote}</p>
                  )}
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleToggleBankActive(acc.id)}
                      className="text-[10px] px-2.5 py-1 rounded-lg bg-[#03261a] hover:bg-[#053625] text-emerald-300 border border-emerald-800 cursor-pointer"
                    >
                      {acc.active ? 'Hide from Checkout' : 'Show on Checkout'}
                    </button>
                    {!acc.isPrimary && (
                      <button
                        type="button"
                        onClick={() => handleSetPrimaryBank(acc.id)}
                        className="text-[10px] px-2.5 py-1 rounded-lg bg-amber-950/50 hover:bg-amber-900/60 text-amber-300 border border-amber-700/50 cursor-pointer"
                      >
                        Make Primary
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Crypto Wallets */}
          <div className="pt-3 border-t border-emerald-900/60 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-emerald-300 mb-1">USDT (TRC-20) Receiving Address:</label>
              <input
                type="text"
                value={cryptoUsdtWallet}
                onChange={(e) => setCryptoUsdtWallet(e.target.value)}
                placeholder="Paste TRC-20 wallet address"
                className="w-full bg-[#01140e] border border-emerald-700 rounded-xl p-2.5 text-white font-mono focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div>
              <label className="block font-semibold text-emerald-300 mb-1">Bitcoin (BTC) Receiving Address:</label>
              <input
                type="text"
                value={cryptoBtcWallet}
                onChange={(e) => setCryptoBtcWallet(e.target.value)}
                placeholder="Paste BTC wallet address"
                className="w-full bg-[#01140e] border border-emerald-700 rounded-xl p-2.5 text-white font-mono focus:outline-none focus:border-emerald-400"
              />
            </div>
          </div>
        </div>

        {/* Section 3B: Telegram Bot Auto Order Notifications (Controlled Live via Firebase) */}
        <div className="bg-[#021811] border border-cyan-800/50 rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-emerald-900/60 pb-3">
            <div className="flex items-center gap-2 text-white font-bold text-sm">
              <Send className="w-4 h-4 text-cyan-400" />
              <span>Telegram Bot Auto-Order Notifications</span>
            </div>
            <label className="flex items-center gap-2 text-xs text-cyan-300 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={notifyOnNewOrder}
                onChange={(e) => setNotifyOnNewOrder(e.target.checked)}
                className="w-4 h-4 rounded text-cyan-500"
              />
              <span>Auto-Send Every New Order to Telegram</span>
            </label>
          </div>

          <p className="text-xs text-emerald-400/80">
            Configure your Telegram Bot from <strong>@BotFather</strong> here. Whenever a customer places a new order, complete order details are automatically sent to your Telegram chat/group in real time. Saved live in Firebase.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="sm:col-span-2">
              <label className="block font-semibold text-emerald-300 mb-1">
                Telegram Bot Token (from @BotFather):
              </label>
              <div className="relative">
                <input
                  type={showBotToken ? 'text' : 'password'}
                  value={telegramBotToken}
                  onChange={(e) => setTelegramBotToken(e.target.value)}
                  placeholder="1234567890:AAxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                  className="w-full bg-[#01140e] border border-emerald-700 rounded-xl p-2.5 pr-10 text-white font-mono focus:outline-none focus:border-cyan-400"
                />
                <button
                  type="button"
                  onClick={() => setShowBotToken(!showBotToken)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                  title={showBotToken ? 'Hide token' : 'Show token'}
                >
                  {showBotToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-emerald-300 mb-1">
                Telegram Chat ID (User / Group / @channel):
              </label>
              <input
                type="text"
                value={telegramChatId}
                onChange={(e) => setTelegramChatId(e.target.value)}
                placeholder="e.g. 8473581350 or -1001234567890"
                className="w-full bg-[#01140e] border border-emerald-700 rounded-xl p-2.5 text-white font-mono focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label className="block font-semibold text-emerald-300 mb-1">
                Bot Username (Optional):
              </label>
              <input
                type="text"
                value={telegramBotUsername}
                onChange={(e) => setTelegramBotUsername(e.target.value)}
                placeholder="e.g. MyPharmacyOrdersBot"
                className="w-full bg-[#01140e] border border-emerald-700 rounded-xl p-2.5 text-white font-mono focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-semibold text-emerald-300 mb-1">
                Order Alert Header Title:
              </label>
              <input
                type="text"
                value={telegramHeaderText}
                onChange={(e) => setTelegramHeaderText(e.target.value)}
                placeholder="NEW UK PHARMACY ORDER RECEIVED"
                className="w-full bg-[#01140e] border border-emerald-700 rounded-xl p-2.5 text-white focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleVerifyTelegramBot}
              disabled={isVerifyingBot}
              className="px-3.5 py-2 rounded-xl bg-[#03261a] hover:bg-[#053625] text-cyan-300 border border-cyan-700/60 font-semibold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{isVerifyingBot ? 'Verifying Bot...' : 'Verify Bot Token'}</span>
            </button>
            <button
              type="button"
              onClick={handleDetectTelegramChat}
              disabled={isDetectingChat}
              className="px-3.5 py-2 rounded-xl bg-[#03261a] hover:bg-[#053625] text-emerald-300 border border-emerald-700/60 font-semibold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isDetectingChat ? 'animate-spin' : ''}`} />
              <span>{isDetectingChat ? 'Detecting Chat ID...' : 'Auto-Detect Chat ID'}</span>
            </button>
            <button
              type="button"
              onClick={handleTestTelegram}
              disabled={isTestingTelegram}
              className="px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isTestingTelegram ? 'Sending Test Alert...' : 'Send Test Order to Telegram'}</span>
            </button>
          </div>

          {telegramBotToken.includes(':') && telegramChatId.trim() === telegramBotToken.trim().split(':')[0] && (
            <div className="p-3 rounded-xl border bg-rose-950/80 border-rose-500/50 text-rose-300 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                You entered the <strong>bot&apos;s own ID</strong> ({telegramChatId.trim()}) as the Chat ID. Telegram does not allow a bot to message itself. Open your bot in Telegram, press <strong>/start</strong>, then click <strong>Auto-Detect Chat ID</strong> (or get your personal ID from <strong>@userinfobot</strong>) and save.
              </span>
            </div>
          )}

          {detectedChats.length > 0 && (
            <div className="p-3 rounded-xl border border-slate-700 bg-[#01140e] space-y-2 text-xs">
              <div className="font-semibold text-white">Detected Telegram Chats (click to select):</div>
              <div className="flex flex-wrap gap-2">
                {detectedChats.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setTelegramChatId(c.id)}
                    className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono cursor-pointer ${
                      telegramChatId.trim() === c.id
                        ? 'bg-[#2563EB] text-white border-[#2563EB] font-bold'
                        : 'bg-[#03261a] text-slate-200 border-slate-700'
                    }`}
                  >
                    {c.title} {c.username ? `(@${c.username})` : ''} • {c.id} [{c.type}]
                  </button>
                ))}
              </div>
            </div>
          )}

          {telegramStatus && (
            <div
              className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                telegramStatus.ok
                  ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300'
                  : 'bg-rose-950/80 border-rose-500/50 text-rose-300'
              }`}
            >
              {telegramStatus.ok ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
              <span>{telegramStatus.text}</span>
            </div>
          )}
        </div>

        {/* Section 4: Secret Admin Login Path, Passcode & Google Authenticator (2FA) */}
        <div className="bg-[#021811] border border-emerald-800/40 rounded-2xl p-5 space-y-5">
          <div className="flex items-center gap-2 text-white font-bold text-sm border-b border-emerald-900/60 pb-3">
            <Lock className="w-4 h-4 text-rose-400" />
            <span>Secret Admin Login URL, Passcode &amp; Google Authenticator (2FA)</span>
          </div>

          {/* Custom Firebase Secret Admin URL */}
          <div className="p-4 rounded-xl bg-[#01140e] border border-amber-700/50 space-y-3 text-xs">
            <div className="flex items-center gap-2 font-bold text-white">
              <Link2 className="w-4 h-4 text-amber-400" />
              <span>Firebase Secret Admin Login Path (e.g. domain/safinu3)</span>
            </div>
            <p className="text-[11px] text-emerald-400/80">
              Admin login is completely hidden from the public website. Only visiting this exact secret path opens the admin login. Stored in Firebase at{' '}
              <code className="text-amber-300 font-mono">settings/store_config.adminSecretSlug</code> — updating it here or directly in Firebase Console changes your login URL immediately.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-5">
                <label className="block font-semibold text-emerald-300 mb-1">Secret Path Slug:</label>
                <div className="flex items-center bg-[#021811] border border-emerald-700 rounded-xl overflow-hidden focus-within:border-amber-400">
                  <span className="px-2.5 text-slate-400 font-mono text-xs">/</span>
                  <input
                    type="text"
                    value={adminSecretSlug}
                    onChange={(e) => setAdminSecretSlug(e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''))}
                    placeholder="safinu3"
                    maxLength={40}
                    className="flex-1 bg-transparent py-2.5 pr-3 text-white font-mono focus:outline-none"
                  />
                </div>
              </div>
              <div className="sm:col-span-7">
                <label className="block font-semibold text-emerald-300 mb-1">Full Secret Admin URL:</label>
                <div className="flex items-center gap-2">
                  <code className="flex-1 bg-[#021811] border border-emerald-800 rounded-xl px-3 py-2.5 font-mono text-[11px] text-amber-300 truncate">
                    {typeof window !== 'undefined' ? `${window.location.origin}/${normalizeAdminSlug(adminSecretSlug)}` : `/${normalizeAdminSlug(adminSecretSlug)}`}
                  </code>
                  <button
                    type="button"
                    onClick={() => {
                      const full = `${window.location.origin}/${normalizeAdminSlug(adminSecretSlug)}`;
                      navigator.clipboard.writeText(full);
                      setCopiedAdminUrl(true);
                      setTimeout(() => setCopiedAdminUrl(false), 2000);
                    }}
                    className="px-3 py-2.5 rounded-xl bg-[#03261a] hover:bg-[#053625] text-emerald-300 border border-emerald-700/60 font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    {copiedAdminUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedAdminUrl ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <p className="text-xs text-emerald-400/80">
            Protect the admin portal with a 4–8 digit numeric passcode stored in Firebase (<code className="text-emerald-300 font-mono">settings/store_config.adminPin</code>). Sessions stay active only in the open browser tab and auto-logout on reload, tab close, or Exit.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs max-w-md">
            <div>
              <label className="block font-semibold text-emerald-300 mb-1">New Passcode (4–8 digits):</label>
              <input
                type="password"
                maxLength={8}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                placeholder="Leave blank to keep current"
                className="w-full bg-[#01140e] border border-emerald-700 rounded-xl p-2.5 text-white font-mono text-center tracking-widest focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div>
              <label className="block font-semibold text-emerald-300 mb-1">Confirm New Passcode:</label>
              <input
                type="password"
                maxLength={8}
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value)}
                placeholder="Confirm passcode"
                className="w-full bg-[#01140e] border border-emerald-700 rounded-xl p-2.5 text-white font-mono text-center tracking-widest focus:outline-none focus:border-emerald-400"
              />
            </div>
          </div>

          {/* Google Authenticator 2FA Setup Card */}
          <div className="p-4 rounded-xl bg-[#01140e] border border-emerald-800/60 space-y-3 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-emerald-400" />
                <span className="font-bold text-white">Google Authenticator (2FA / TOTP)</span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    twoFactorEnabled
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-slate-800 text-slate-300 border border-slate-700'
                  }`}
                >
                  {twoFactorEnabled ? 'ENABLED' : 'OFF'}
                </span>
              </div>
              {twoFactorEnabled ? (
                <button
                  type="button"
                  onClick={handleDisable2FA}
                  className="px-3 py-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-800 text-rose-200 border border-rose-700/50 text-[11px] font-bold cursor-pointer"
                >
                  Disable 2FA
                </button>
              ) : (
                !pendingSecret && (
                  <button
                    type="button"
                    onClick={handleStart2FASetup}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" />
                    <span>Set Up Google Authenticator</span>
                  </button>
                )
              )}
            </div>

            {twoFaStatus && (
              <div
                className={`p-2.5 rounded-lg border text-[11px] ${
                  twoFaStatus.ok
                    ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300'
                    : 'bg-rose-950/80 border-rose-500/50 text-rose-300'
                }`}
              >
                {twoFaStatus.text}
              </div>
            )}

            {pendingSecret && (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 pt-2 border-t border-emerald-900/60 items-center">
                <div className="sm:col-span-4 flex flex-col items-center gap-2">
                  {qrDataUrl && (
                    <img
                      src={qrDataUrl}
                      alt="Google Authenticator QR Code"
                      className="w-40 h-40 rounded-xl bg-white p-2 border border-emerald-700"
                    />
                  )}
                  <span className="text-[10px] text-emerald-400/80 text-center">
                    Generated locally in browser
                  </span>
                </div>
                <div className="sm:col-span-8 space-y-3">
                  <div>
                    <div className="text-[11px] font-semibold text-emerald-300 mb-1">
                      1. Scan QR code or enter setup key manually:
                    </div>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 bg-[#021811] border border-emerald-800 rounded-lg px-2.5 py-1.5 font-mono text-[11px] text-white break-all select-all">
                        {pendingSecret}
                      </code>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(pendingSecret);
                          setCopiedSecret(true);
                          setTimeout(() => setCopiedSecret(false), 2000);
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#03261a] text-emerald-300 border border-emerald-700/60 text-[11px] font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        {copiedSecret ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedSecret ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] font-semibold text-emerald-300 mb-1">
                      2. Enter the 6-digit code from Google Authenticator to activate:
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={verifyCodeInput}
                        onChange={(e) => setVerifyCodeInput(e.target.value.replace(/\D/g, ''))}
                        placeholder="123456"
                        className="w-36 bg-[#021811] border border-emerald-700 rounded-lg p-2 text-white font-mono text-center tracking-widest focus:outline-none focus:border-emerald-400"
                      />
                      <button
                        type="button"
                        onClick={handleConfirmEnable2FA}
                        disabled={verifyCodeInput.length !== 6}
                        className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] cursor-pointer disabled:opacity-40"
                      >
                        Verify &amp; Enable 2FA
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingSecret(null)}
                        className="px-2.5 py-2 rounded-lg bg-[#03261a] text-slate-300 text-[11px] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Section 5: Google Sheets Real-Time Sync */}
        <div className="bg-[#021811] border border-emerald-800/40 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-emerald-900/60 pb-3">
            <div className="flex items-center gap-2 text-white font-bold text-sm">
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              <span>Google Sheets Real-Time Order Sync (Deduplicated)</span>
            </div>
            <label className="flex items-center gap-2 text-xs text-emerald-300 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={googleSheetsAutoSync}
                onChange={(e) => setGoogleSheetsAutoSync(e.target.checked)}
                className="w-4 h-4 rounded text-emerald-500"
              />
              <span>Auto-Sync Orders</span>
            </label>
          </div>

          <p className="text-xs text-emerald-400/80">
            Automatically sends new orders and status updates to your Google Sheet using Order ID upsert so duplicates are never created. Customer phone and email are sent masked.
          </p>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-emerald-300 mb-1">
                Google Apps Script Web App URL (HTTPS):
              </label>
              <input
                type="url"
                value={googleSheetsWebhookUrl}
                onChange={(e) => setGoogleSheetsWebhookUrl(e.target.value)}
                placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                className="w-full bg-[#01140e] border border-emerald-700 rounded-xl p-2.5 text-white font-mono text-[11px] focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleTestSheetsWebhook}
                disabled={isTestingSheets || !googleSheetsWebhookUrl.trim()}
                className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isTestingSheets ? 'Testing Webhook...' : 'Test Webhook'}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAppsScript(!showAppsScript)}
                className="px-3.5 py-2 rounded-xl bg-[#03261a] hover:bg-[#053625] text-emerald-300 border border-emerald-700/60 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>{showAppsScript ? 'Hide Apps Script Code' : 'Show Apps Script Code'}</span>
              </button>
            </div>

            {sheetsStatus && (
              <div
                className={`p-2.5 rounded-xl border text-[11px] ${
                  sheetsStatus.ok
                    ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300'
                    : 'bg-rose-950/80 border-rose-500/50 text-rose-300'
                }`}
              >
                {sheetsStatus.text}
              </div>
            )}

            {showAppsScript && (
              <div className="rounded-xl bg-[#010b08] border border-emerald-800/60 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-emerald-300 font-bold text-[11px]">
                    Code.gs — Paste into Extensions &rarr; Apps Script
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(GOOGLE_APPS_SCRIPT_TEMPLATE);
                      setCopiedScript(true);
                      setTimeout(() => setCopiedScript(false), 2000);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-800/60 hover:bg-emerald-700 text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    {copiedScript ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedScript ? 'Copied!' : 'Copy Code'}</span>
                  </button>
                </div>
                <pre className="text-[10px] font-mono text-emerald-200/90 overflow-x-auto max-h-60 custom-scrollbar p-2 bg-black/40 rounded-lg">
                  {GOOGLE_APPS_SCRIPT_TEMPLATE}
                </pre>
              </div>
            )}
          </div>
        </div>

        {/* Primary Save Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSaving}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 text-white font-bold text-xs shadow-lg flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Saving Configurations...' : 'Save Dispensary Settings'}</span>
          </button>
        </div>
      </form>

      {/* Manual Database Restore (Never runs automatically) */}
      <div className="pt-2">
        <div className="bg-[#021811] border border-emerald-800/40 rounded-2xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-white font-bold text-xs">
            <Database className="w-4 h-4 text-amber-400" />
            <span>Manual Database Seed / Default Catalog Restore</span>
          </div>
          <p className="text-xs text-emerald-400/80">
            Auto-seeding is <strong>OFF</strong> — your website always displays live Firebase data only. Use this button only if you manually want to populate default medications, coupons, and categories into Firebase.
          </p>
          {seedStatus && (
            <div className="p-2.5 rounded-lg bg-emerald-950 border border-emerald-500 text-emerald-300 text-[11px]">
              {seedStatus}
            </div>
          )}
          <button
            type="button"
            onClick={handleSeedDatabase}
            disabled={isSeeding}
            className="px-4 py-2 rounded-xl bg-[#03261a] hover:bg-[#053625] text-emerald-300 hover:text-white border border-emerald-700/50 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSeeding ? 'animate-spin' : ''}`} />
            <span>{isSeeding ? 'Syncing...' : 'Manually Seed Default Catalog'}</span>
          </button>
        </div>
      </div>

      {/* Audit Logs Table */}
      <div className="bg-[#021811] border border-emerald-800/40 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-bold text-white">Dispensary Audit Log History</h3>
          </div>
          <button
            onClick={loadLogs}
            className="text-xs text-emerald-400 hover:text-emerald-200 flex items-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Refresh Logs</span>
          </button>
        </div>

        {auditLogs.length === 0 ? (
          <div className="py-8 text-center text-emerald-500/70 text-xs">
            No admin actions logged yet. Activities such as updating orders, medicines, or stock appear here.
          </div>
        ) : (
          <div className="divide-y divide-emerald-900/40 max-h-72 overflow-y-auto custom-scrollbar">
            {auditLogs.slice(0, 15).map((log) => (
              <div key={log.id} className="py-2.5 flex items-center justify-between text-xs gap-3">
                <div>
                  <div className="font-semibold text-white">{log.action}</div>
                  <div className="text-[10px] text-emerald-400/80">
                    Target: {log.affectedItem} {log.details ? `• ${log.details}` : ''}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-[10px] px-2 py-0.5 rounded bg-[#01140e] text-emerald-400 border border-emerald-800">
                    {log.category}
                  </span>
                  <div className="text-[9px] font-mono text-emerald-500 mt-1">
                    {new Date(log.timestamp).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })},{' '}
                    {new Date(log.timestamp).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

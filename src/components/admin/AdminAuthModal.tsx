import React, { useState, useEffect } from 'react';
import { Lock, ShieldCheck, AlertCircle, X, Delete, Smartphone, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { verifyTotpCode } from '../../utils/totp';

interface AdminAuthModalProps {
  correctPin: string;
  twoFactorEnabled?: boolean;
  twoFactorSecret?: string;
  onUnlock: () => void;
  onCancel: () => void;
}

export const AdminAuthModal: React.FC<AdminAuthModalProps> = ({
  correctPin,
  twoFactorEnabled = false,
  twoFactorSecret = '',
  onUnlock,
  onCancel
}) => {
  const requires2FA = Boolean(twoFactorEnabled && twoFactorSecret && twoFactorSecret.trim().length >= 16);
  const expectedPin = (correctPin || '2026').trim();
  const pinLength = Math.max(4, expectedPin.length);

  const [step, setStep] = useState<'pin' | 'totp'>('pin');
  const [pin, setPin] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  const handleVerifyPin = (candidate: string) => {
    if (candidate === expectedPin) {
      setError(null);
      if (requires2FA) {
        setStep('totp');
        setTotpCode('');
      } else {
        onUnlock();
      }
    } else {
      setError('Invalid admin passcode. Please try again.');
      setTimeout(() => setPin(''), 250);
    }
  };

  const handleDigitClick = (digit: string) => {
    setError(null);
    if (step === 'pin') {
      if (pin.length < pinLength) {
        const nextPin = pin + digit;
        setPin(nextPin);
        if (nextPin.length === pinLength) {
          handleVerifyPin(nextPin);
        }
      }
    } else {
      if (totpCode.length < 6) {
        const nextCode = totpCode + digit;
        setTotpCode(nextCode);
        if (nextCode.length === 6) {
          void handleVerifyTotp(nextCode);
        }
      }
    }
  };

  const handleBackspace = () => {
    setError(null);
    if (step === 'pin') {
      setPin((prev) => prev.slice(0, -1));
    } else {
      setTotpCode((prev) => prev.slice(0, -1));
    }
  };

  const handleClear = () => {
    setError(null);
    if (step === 'pin') setPin('');
    else setTotpCode('');
  };

  const handleVerifyTotp = async (candidate: string) => {
    const clean = candidate.replace(/\s+/g, '');
    if (clean.length !== 6) {
      setError('Enter the 6-digit code from Google Authenticator.');
      return;
    }
    setIsVerifying(true);
    setError(null);
    try {
      const valid = await verifyTotpCode(twoFactorSecret, clean);
      if (valid) {
        onUnlock();
      } else {
        setError('Invalid or expired 6-digit authenticator code.');
        setTimeout(() => setTotpCode(''), 250);
      }
    } catch {
      setError('Verification error. Please check your device clock and try again.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 'pin') {
      handleVerifyPin(pin);
    } else {
      void handleVerifyTotp(totpCode);
    }
  };

  // Allow keyboard numeric entry for convenience
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (/^\d$/.test(e.key)) {
        handleDigitClick(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const activeDigits = step === 'pin' ? pin : totpCode;
  const activeCount = step === 'pin' ? pinLength : 6;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#010b08]/95 backdrop-blur-md">
      <div className="relative w-full max-w-sm bg-[#021811] border border-emerald-700/60 rounded-3xl p-6 sm:p-7 shadow-2xl space-y-5">
        {/* Cancel Button */}
        <button
          onClick={onCancel}
          className="absolute top-4 right-4 p-2 rounded-xl text-emerald-400 hover:text-white hover:bg-emerald-900/50 transition-colors cursor-pointer"
          title="Return to Storefront"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center space-y-2 pt-1">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center mx-auto shadow-lg shadow-emerald-900/60 border border-emerald-400/30">
            {step === 'pin' ? (
              <Lock className="w-7 h-7 text-white" />
            ) : (
              <Smartphone className="w-7 h-7 text-white" />
            )}
          </div>
          <div>
            <h2 className="text-lg font-bold text-white font-serif-heading">
              {step === 'pin' ? 'Admin Control Center' : 'Google Authenticator (2FA)'}
            </h2>
            <p className="text-xs text-emerald-400/80 mt-0.5">
              {step === 'pin'
                ? 'Enter your dispensary passcode to unlock'
                : 'Enter the 6-digit verification code from your authenticator app'}
            </p>
          </div>

          {requires2FA && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950 border border-emerald-700/60 text-[10px] font-semibold text-emerald-300">
              {step === 'totp' ? (
                <>
                  <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                  <span>Step 2 of 2 • 2FA Active</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-3 h-3 text-emerald-400" />
                  <span>Step 1 of 2 • 2FA Protected</span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-2.5 rounded-xl bg-rose-950/80 border border-rose-600/50 text-rose-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Dots / Code Display */}
        <form onSubmit={handleFormSubmit} className="space-y-4">
          <div className="flex items-center justify-center gap-2.5 py-1">
            {Array.from({ length: activeCount }).map((_, idx) => {
              const filled = idx < activeDigits.length;
              return (
                <div
                  key={idx}
                  className={`w-10 h-12 rounded-xl border flex items-center justify-center font-mono text-lg font-bold transition-all ${
                    filled
                      ? 'bg-emerald-950 border-emerald-400 text-white shadow-inner'
                      : 'bg-[#01140e] border-emerald-800/70 text-emerald-700'
                  }`}
                >
                  {filled ? (step === 'pin' ? '•' : activeDigits[idx]) : ''}
                </div>
              );
            })}
          </div>

          {/* Numeric Keypad */}
          <div className="grid grid-cols-3 gap-2.5">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                disabled={isVerifying}
                onClick={() => handleDigitClick(digit)}
                className="h-12 rounded-xl bg-[#01140e] hover:bg-[#03261a] active:scale-95 border border-emerald-800/60 text-white font-mono font-bold text-base transition-all cursor-pointer disabled:opacity-50"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={handleClear}
              className="h-12 rounded-xl bg-[#01140e] hover:bg-rose-950/50 border border-emerald-800/60 text-emerald-400 hover:text-rose-200 text-xs font-bold transition-all cursor-pointer"
            >
              CLR
            </button>
            <button
              type="button"
              disabled={isVerifying}
              onClick={() => handleDigitClick('0')}
              className="h-12 rounded-xl bg-[#01140e] hover:bg-[#03261a] active:scale-95 border border-emerald-800/60 text-white font-mono font-bold text-base transition-all cursor-pointer disabled:opacity-50"
            >
              0
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              className="h-12 rounded-xl bg-[#01140e] hover:bg-[#03261a] border border-emerald-800/60 text-emerald-300 hover:text-white flex items-center justify-center transition-all cursor-pointer"
              title="Backspace"
            >
              <Delete className="w-5 h-5" />
            </button>
          </div>

          <button
            type="submit"
            disabled={isVerifying || (step === 'pin' ? pin.length < pinLength : totpCode.length < 6)}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 text-white font-bold text-xs shadow-lg transition-all cursor-pointer disabled:opacity-40"
          >
            {isVerifying
              ? 'Verifying 2FA Code...'
              : step === 'pin'
              ? requires2FA
                ? 'Continue to 2FA Verification'
                : 'Unlock Admin Panel'
              : 'Verify & Unlock Session'}
          </button>

          {step === 'totp' && (
            <button
              type="button"
              onClick={() => {
                setStep('pin');
                setPin('');
                setTotpCode('');
                setError(null);
              }}
              className="w-full py-2 text-xs text-emerald-400 hover:text-white flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Passcode</span>
            </button>
          )}
        </form>

        {/* Session Auto-Logout Notice */}
        <div className="pt-3 border-t border-emerald-900/60 text-center space-y-1">
          <p className="text-[10px] text-emerald-400/75 leading-relaxed">
            Auto-Logout Active: Session stays open only in this browser tab. Reloading or closing the tab automatically logs you out.
          </p>
          <p className="text-[10px] text-emerald-600 font-mono">
            PureSleep Pharma • Secure Dispensary Portal
          </p>
        </div>
      </div>
    </div>
  );
};

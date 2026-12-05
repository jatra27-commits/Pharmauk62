import React from 'react';
import { 
  ShieldCheck, 
  Truck, 
  Lock, 
  Clock, 
  CreditCard, 
  MessageCircle, 
  Send, 
  ArrowRight, 
  CheckCircle2, 
  Star, 
  Pill, 
  Sparkles,
  Zap,
  Boxes
} from 'lucide-react';
import { NavigationTab } from '../types';

interface HeroSectionProps {
  setActiveTab?: (tab: NavigationTab) => void;
  onExploreClick?: () => void;
  onBrowseTreatments?: () => void;
  onStartTriage?: () => void;
  setIsSupportOpen?: (open: boolean) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  setActiveTab,
  onExploreClick,
  onBrowseTreatments,
  onStartTriage,
  setIsSupportOpen
}) => {
  const handleExplore = () => {
    if (typeof onBrowseTreatments === 'function') {
      onBrowseTreatments();
    } else if (typeof onExploreClick === 'function') {
      onExploreClick();
    } else {
      const el = document.getElementById('treatments-section');
      el?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleTriage = () => {
    if (typeof onStartTriage === 'function') {
      onStartTriage();
    } else if (typeof setActiveTab === 'function') {
      setActiveTab('triage');
    }
  };

  const handleSupport = () => {
    if (typeof setIsSupportOpen === 'function') {
      setIsSupportOpen(true);
    } else if (typeof setActiveTab === 'function') {
      setActiveTab('triage');
    }
  };
  return (
    <div className="relative overflow-hidden bg-gradient-to-b from-[#101827] via-[#131f35] to-[#101827] border-b border-slate-800/80 py-8 sm:py-12 md:py-16">
      {/* Subtle background ambient glowing orbs */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] sm:w-[640px] h-[300px] sm:h-[360px] bg-[#2563EB]/12 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-10 right-10 w-[260px] h-[260px] bg-[#60A5FA]/10 rounded-full blur-2xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Main Hero Content */}
        <div className="text-center max-w-3xl mx-auto space-y-4 sm:space-y-6">
          {/* Trust Badge */}
          <div className="inline-flex items-center gap-2 px-3 sm:px-3.5 py-1.5 rounded-full bg-[#172339] border border-[#60A5FA]/30 text-[#60A5FA] text-[11px] sm:text-xs font-semibold">
            <span className="flex h-2 w-2 relative shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#16A34A] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#16A34A]" />
            </span>
            <span>UK Next-Day Delivery • 100% Discreet Packaging</span>
          </div>

          {/* Headline */}
          <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white font-serif-heading leading-tight px-1">
            PureSleep Pharma — The UK’s Most Trusted{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#60A5FA] to-[#2563EB]">
              Online Pharmacy
            </span>
          </h1>

          {/* Subtext */}
          <p className="text-sm sm:text-base md:text-lg text-slate-300 max-w-2xl mx-auto font-normal leading-relaxed">
            Genuine Sleep Aids, Anxiety Relief, Pain Management &amp; Nootropics delivered straight to your door. No doctor appointments or queues — discreet, fast, and reliable.
          </p>

          {/* Action CTAs */}
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-2.5 sm:gap-3 pt-1 sm:pt-2 max-w-md sm:max-w-none mx-auto">
            <button
              onClick={handleExplore}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-blue-500 text-white font-bold text-sm shadow-lg shadow-blue-950/60 border border-[#60A5FA]/40 transition-all hover:-translate-y-0.5 flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Explore Full Catalog</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <a
              href="https://wa.me/message/DCDJEBZXRXSHJ1"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto px-5 py-3 rounded-xl bg-[#172339] hover:bg-slate-800 text-emerald-300 border border-slate-700 font-semibold text-sm transition-all flex items-center justify-center gap-2 hover:text-white"
              title="Order via WhatsApp: 07877 180391"
            >
              <MessageCircle className="w-4 h-4 text-[#25D366] shrink-0" />
              <span>WhatsApp: 07877 180391</span>
            </a>

            <a
              href="https://t.me/bossofbenzoo"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto px-5 py-3 rounded-xl bg-[#172339] hover:bg-slate-800 text-[#60A5FA] border border-slate-700 font-semibold text-sm transition-all flex items-center justify-center gap-2 hover:text-white"
              title="Telegram: @bossofbenzoo"
            >
              <Send className="w-4 h-4 text-[#60A5FA] shrink-0" />
              <span>Telegram: @bossofbenzoo</span>
            </a>
          </div>

          {/* Rating & Standards Strip */}
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-6 pt-2 sm:pt-4 text-xs text-slate-300">
            <div className="flex items-center gap-1.5 bg-[#172339] px-3 py-1.5 rounded-lg border border-slate-800">
              <div className="flex text-amber-400">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-3.5 h-3.5 fill-amber-400" />
                ))}
              </div>
              <span className="font-bold text-white">4.9 / 5.0</span>
              <span className="text-slate-400 hidden xs:inline sm:inline">(3,420+ UK Reviews)</span>
            </div>
            <div className="flex items-center gap-1.5 text-[#60A5FA]">
              <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
              <span>MHRA &amp; GPhC Regulated Standards</span>
            </div>
          </div>
        </div>

        {/* 5 Core Trust Badges Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3.5 mt-8 sm:mt-12 pt-6 sm:pt-8 border-t border-slate-800/80">
          <div className="p-3 sm:p-3.5 rounded-xl bg-[#172339]/90 border border-slate-800 hover:border-[#60A5FA]/40 transition-all flex flex-col items-center text-center">
            <div className="w-9 h-9 rounded-lg bg-[#2563EB]/15 border border-[#60A5FA]/30 flex items-center justify-center text-[#60A5FA] mb-2">
              <Truck className="w-4.5 h-4.5" />
            </div>
            <h4 className="text-xs font-bold text-white">Royal Mail Tracked 24</h4>
            <p className="text-[11px] text-slate-400 mt-0.5">Next-day direct to your letterbox</p>
          </div>

          <div className="p-3 sm:p-3.5 rounded-xl bg-[#172339]/90 border border-slate-800 hover:border-[#60A5FA]/40 transition-all flex flex-col items-center text-center">
            <div className="w-9 h-9 rounded-lg bg-[#2563EB]/15 border border-[#60A5FA]/30 flex items-center justify-center text-[#60A5FA] mb-2">
              <Lock className="w-4.5 h-4.5" />
            </div>
            <h4 className="text-xs font-bold text-white">100% Plain Packaging</h4>
            <p className="text-[11px] text-slate-400 mt-0.5">Zero markings or logos for privacy</p>
          </div>

          <div className="p-3 sm:p-3.5 rounded-xl bg-[#172339]/90 border border-slate-800 hover:border-[#60A5FA]/40 transition-all flex flex-col items-center text-center">
            <div className="w-9 h-9 rounded-lg bg-[#2563EB]/15 border border-[#60A5FA]/30 flex items-center justify-center text-[#60A5FA] mb-2">
              <ShieldCheck className="w-4.5 h-4.5" />
            </div>
            <h4 className="text-xs font-bold text-white">100% Genuine Stock</h4>
            <p className="text-[11px] text-slate-400 mt-0.5">Blister-sealed batch-tested meds</p>
          </div>

          <div className="p-3 sm:p-3.5 rounded-xl bg-[#172339]/90 border border-slate-800 hover:border-[#60A5FA]/40 transition-all flex flex-col items-center text-center">
            <div className="w-9 h-9 rounded-lg bg-[#2563EB]/15 border border-[#60A5FA]/30 flex items-center justify-center text-[#60A5FA] mb-2">
              <CreditCard className="w-4.5 h-4.5" />
            </div>
            <h4 className="text-xs font-bold text-white">Bank Transfer &amp; Crypto</h4>
            <p className="text-[11px] text-slate-400 mt-0.5">Secure, Anonymous &amp; Fast</p>
          </div>

          <div className="col-span-2 sm:col-span-2 lg:col-span-1 p-3 sm:p-3.5 rounded-xl bg-[#172339]/90 border border-slate-800 hover:border-[#60A5FA]/40 transition-all flex flex-col items-center text-center">
            <div className="w-9 h-9 rounded-lg bg-[#2563EB]/15 border border-[#60A5FA]/30 flex items-center justify-center text-[#60A5FA] mb-2">
              <Clock className="w-4.5 h-4.5" />
            </div>
            <h4 className="text-xs font-bold text-white">24/7 Clinical Support</h4>
            <p className="text-[11px] text-slate-400 mt-0.5">On-call dispensary pharmacists</p>
          </div>
        </div>

        {/* Bulk Purchase Inquiry Banner */}
        <div className="mt-6 sm:mt-8 p-4 sm:p-5 rounded-2xl bg-[#172339] border border-[#60A5FA]/25 shadow-xl flex flex-col lg:flex-row items-center justify-between gap-4 text-center lg:text-left">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#2563EB]/15 border border-[#60A5FA]/30 flex items-center justify-center text-[#60A5FA] shrink-0">
              <Boxes className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base md:text-lg font-bold text-white tracking-tight flex flex-wrap items-center justify-center lg:justify-start gap-2">
                <span>Interested in purchasing in bulk?</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#2563EB]/25 text-[#60A5FA] border border-[#60A5FA]/35 uppercase tracking-wider">
                  Bulk &amp; Wholesale
                </span>
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 mt-0.5 max-w-2xl">
                Contact us directly via WhatsApp or Telegram to discuss quantities and receive our best bulk pricing.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0 w-full lg:w-auto justify-center">
            <a
              href="https://wa.me/message/DCDJEBZXRXSHJ1"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-[#16A34A]/20 hover:bg-[#16A34A]/30 text-emerald-200 hover:text-white border border-[#16A34A]/50 font-semibold text-xs transition-all flex items-center justify-center gap-2 whitespace-nowrap"
              title="WhatsApp Wholesale: 07877 180391"
            >
              <MessageCircle className="w-4 h-4 text-[#25D366] shrink-0" />
              <span>WhatsApp (07877 180391)</span>
            </a>

            <a
              href="https://t.me/bossofbenzoo"
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-xl bg-[#2563EB]/20 hover:bg-[#2563EB]/30 text-blue-200 hover:text-white border border-[#60A5FA]/40 font-semibold text-xs transition-all flex items-center justify-center gap-2 whitespace-nowrap"
              title="Telegram Wholesale: @bossofbenzoo"
            >
              <Send className="w-4 h-4 text-[#60A5FA] shrink-0" />
              <span>Telegram (@bossofbenzoo)</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

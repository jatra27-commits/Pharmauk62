import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  ShoppingBag,
  Menu,
  X,
  MessageSquare,
  ShieldCheck,
  Truck,
  Pill,
  Star,
  HelpCircle,
  RotateCcw,
  MessageCircle,
  Send
} from 'lucide-react';
import { NavigationTab, MedicineProduct, CartItem } from '../types';

interface HeaderProps {
  activeTab: NavigationTab;
  setActiveTab: (tab: NavigationTab) => void;
  products?: MedicineProduct[];
  cartItems?: CartItem[];
  cartCount?: number;
  setIsCartOpen?: (open: boolean) => void;
  onOpenCart?: () => void;
  onSelectProduct?: (product: MedicineProduct) => void;
  setIsSupportOpen?: (open: boolean) => void;
  searchQuery?: string;
  setSearchQuery?: (query: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  products = [],
  cartItems = [],
  cartCount,
  setIsCartOpen,
  onOpenCart,
  onSelectProduct,
  setIsSupportOpen,
  searchQuery: externalSearchQuery,
  setSearchQuery: externalSetSearchQuery
}) => {
  const [internalSearchQuery, setInternalSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);

  // Clean up any legacy text-format / text-scale classes from prior visits
  useEffect(() => {
    const legacyClasses = [
      'text-format-modern',
      'text-format-clean',
      'text-format-lexend',
      'text-format-classic',
      'text-scale-compact',
      'text-scale-normal',
      'text-scale-large'
    ];
    document.documentElement.classList.remove(...legacyClasses);
    document.body.classList.remove(...legacyClasses);
    try {
      localStorage.removeItem('pure_pharma_text_format');
      localStorage.removeItem('pure_pharma_text_size');
    } catch {
      // Ignore storage errors
    }
  }, []);

  const searchQuery = externalSearchQuery !== undefined ? externalSearchQuery : internalSearchQuery;
  const updateSearchQuery = (val: string) => {
    if (externalSetSearchQuery) {
      externalSetSearchQuery(val);
    } else {
      setInternalSearchQuery(val);
    }
  };

  const handleSupportClick = () => {
    if (typeof setIsSupportOpen === 'function') {
      setIsSupportOpen(true);
    } else if (typeof setActiveTab === 'function') {
      setActiveTab('triage');
    }
  };

  const handleCartClick = () => {
    if (typeof onOpenCart === 'function') {
      onOpenCart();
    } else if (typeof setIsCartOpen === 'function') {
      setIsCartOpen(true);
    }
  };

  const handleProductSelect = (product: MedicineProduct) => {
    if (typeof onSelectProduct === 'function') {
      onSelectProduct(product);
    } else if (typeof setActiveTab === 'function') {
      setActiveTab('shop');
      updateSearchQuery(product.name);
    }
    setIsSearchOpen(false);
    setIsMobileMenuOpen(false);
  };

  const safeCartItems = Array.isArray(cartItems) ? cartItems : [];
  const calculatedCount = safeCartItems.reduce((acc, item) => acc + (item?.quantity || 0), 0);
  const totalCartCount = typeof cartCount === 'number' ? cartCount : calculatedCount;
  const totalCartValue = safeCartItems.reduce(
    (acc, item) => acc + ((item?.selectedPack?.price || 0) * (item?.quantity || 0)),
    0
  );

  // Live Firebase product search results
  const searchResults =
    searchQuery.trim() === ''
      ? []
      : products
          .filter(
            (p) =>
              (p.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
              (p.genericName || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
              (p.category || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
              (p.activeIngredient || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
              (p.bnfIndication || '').toLowerCase().includes(searchQuery.toLowerCase())
          )
          .slice(0, 6);

  // Close search dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      const inDesktop = searchRef.current && searchRef.current.contains(target);
      const inMobile = mobileSearchRef.current && mobileSearchRef.current.contains(target);
      if (!inDesktop && !inMobile) {
        setIsSearchOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navBtnClass = (active: boolean) =>
    `px-2.5 xl:px-3 py-1.5 rounded-lg text-xs xl:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 ${
      active
        ? 'bg-[#2563EB]/20 text-[#60A5FA] border border-[#60A5FA]/40 shadow-sm'
        : 'text-slate-300 hover:text-white hover:bg-slate-800/70 border border-transparent'
    }`;

  const renderSearchDropdown = () => (
    <div className="absolute top-full left-0 right-0 mt-2 bg-[#172339] border border-slate-700 rounded-xl shadow-2xl overflow-hidden z-50 max-h-80 sm:max-h-96 overflow-y-auto">
      <div className="px-3 py-2 border-b border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-[#60A5FA] flex items-center justify-between">
        <span>Found {searchResults.length} Products</span>
        <span className="text-slate-400 hidden sm:inline">Tap to view</span>
      </div>
      {searchResults.length > 0 ? (
        <div className="divide-y divide-slate-800/80">
          {searchResults.map((product) => (
            <button
              key={product.id}
              onClick={() => handleProductSelect(product)}
              className="w-full p-3 text-left hover:bg-slate-800/70 transition-colors flex items-center justify-between gap-3 group cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#2563EB]/15 border border-[#60A5FA]/30 flex items-center justify-center text-[#60A5FA] shrink-0">
                  <Pill className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white group-hover:text-[#60A5FA] transition-colors truncate">
                    {product.name}
                  </p>
                  <p className="text-xs text-slate-400 truncate">
                    {product.category} • {product.strength}
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs sm:text-sm font-bold text-[#60A5FA]">
                  £{(product.basePrice || 0).toFixed(2)}
                </p>
                {product.inStock ? (
                  <span className="text-[10px] text-emerald-300 bg-[#16A34A]/15 px-1.5 py-0.5 rounded border border-[#16A34A]/40">
                    In Stock
                  </span>
                ) : (
                  <span className="text-[10px] text-rose-300 bg-rose-950/60 px-1.5 py-0.5 rounded border border-rose-800/60">
                    Out of Stock
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="p-4 text-center text-xs text-slate-400">
          No medications found matching "{searchQuery}".
        </div>
      )}
    </div>
  );

  return (
    <header className="sticky top-0 z-40 w-full bg-[#101827]/95 backdrop-blur-md border-b border-slate-800 shadow-lg shadow-black/20">
      {/* Top Trust & Quick Contact Bar */}
      <div className="bg-[#0c1322] border-b border-slate-800/80 text-[11px] sm:text-xs py-1.5 px-3 sm:px-4 text-slate-300">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex items-center gap-1.5 text-[#60A5FA] font-medium truncate">
              <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A] shrink-0 animate-pulse" />
              <span className="truncate">UK Royal Mail Tracked 24 • Next-Day</span>
            </span>
            <span className="hidden lg:inline-flex items-center gap-1 text-slate-400 whitespace-nowrap">
              <ShieldCheck className="w-3.5 h-3.5 text-[#60A5FA]" />
              100% Discreet Plain Packaging
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <button
              onClick={() => setActiveTab('track-order')}
              className="hover:text-[#60A5FA] transition-colors hidden sm:flex items-center gap-1 cursor-pointer text-slate-300 whitespace-nowrap"
            >
              <Truck className="w-3.5 h-3.5 text-[#60A5FA]" />
              Track Parcel
            </button>
            <span className="text-slate-700 hidden sm:inline">|</span>
            <a
              href="https://wa.me/message/DCDJEBZXRXSHJ1"
              target="_blank"
              rel="noopener noreferrer"
              className="text-emerald-400 hover:text-emerald-300 transition-colors font-medium flex items-center gap-1 whitespace-nowrap"
              title="Chat on WhatsApp: 07877 180391"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" />
              <span className="hidden xs:inline sm:inline">WhatsApp:</span> 07877 180391
            </a>
            <span className="text-slate-700 hidden md:inline">|</span>
            <a
              href="https://t.me/bossofbenzoo"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#60A5FA] hover:text-blue-300 transition-colors font-medium hidden md:flex items-center gap-1 whitespace-nowrap"
              title="Chat on Telegram: @bossofbenzoo"
            >
              <Send className="w-3 h-3" />
              @bossofbenzoo
            </a>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3">
        <div className="flex items-center justify-between gap-2 sm:gap-4">
          {/* Brand Logo */}
          <button
            onClick={() => {
              setActiveTab('home');
              setIsMobileMenuOpen(false);
            }}
            className="flex items-center gap-2 sm:gap-2.5 text-left group cursor-pointer focus:outline-none shrink-0"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-[#2563EB] to-blue-700 flex items-center justify-center shadow-lg shadow-blue-950/60 border border-[#60A5FA]/40 group-hover:scale-105 transition-transform shrink-0">
              <Pill className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-white" />
            </div>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="text-base sm:text-xl font-bold tracking-tight text-white font-serif-heading">
                  PureSleep
                </span>
                <span className="text-[10px] sm:text-xs px-1.5 py-0.5 rounded bg-[#2563EB]/25 text-[#60A5FA] font-semibold border border-[#60A5FA]/30 tracking-wide uppercase">
                  Pharma
                </span>
              </div>
              <p className="text-[10px] sm:text-[11px] text-slate-400 font-medium hidden xs:block sm:block">
                UK Online Pharmacy
              </p>
            </div>
          </button>

          {/* Desktop Search Bar */}
          <div ref={searchRef} className="relative hidden md:flex flex-1 max-w-xs lg:max-w-sm xl:max-w-md mx-1">
            <div className="relative w-full">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  updateSearchQuery(e.target.value);
                  setIsSearchOpen(true);
                }}
                onFocus={() => setIsSearchOpen(true)}
                placeholder="Search medications, strength..."
                className="w-full bg-[#172339] border border-slate-700/80 rounded-xl pl-9 pr-8 py-2 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#60A5FA] focus:ring-1 focus:ring-[#60A5FA] transition-all"
              />
              <Search className="w-4 h-4 text-[#60A5FA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => updateSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            {isSearchOpen && searchQuery.trim() !== '' && renderSearchDropdown()}
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1 shrink-0">
            <button onClick={() => setActiveTab('shop')} className={navBtnClass(activeTab === 'shop' || activeTab === 'home')}>
              Shop
            </button>
            <button onClick={() => setActiveTab('categories')} className={navBtnClass(activeTab === 'categories')}>
              Categories
            </button>
            <button
              onClick={() => setActiveTab('track-order')}
              className={navBtnClass(activeTab === 'track-order' || activeTab === 'tracking')}
            >
              <Truck className="w-3.5 h-3.5 text-[#60A5FA]" />
              Track
            </button>
            <button onClick={() => setActiveTab('auto-refill')} className={navBtnClass(activeTab === 'auto-refill')}>
              <RotateCcw className="w-3.5 h-3.5 text-[#60A5FA]" />
              Refill
            </button>
            <button onClick={() => setActiveTab('reviews')} className={navBtnClass(activeTab === 'reviews')}>
              <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
              Reviews
            </button>
          </nav>

          {/* Right Action Icons: Support, Cart & Mobile Menu */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={handleSupportClick}
              className="p-2 sm:px-3 sm:py-2 rounded-xl bg-[#172339] border border-slate-700 hover:border-[#60A5FA] text-[#60A5FA] hover:text-white transition-all cursor-pointer relative group flex items-center gap-1.5"
              title="Pharmacist Live Chat"
              aria-label="Pharmacist Live Chat"
            >
              <MessageSquare className="w-4 h-4 shrink-0" />
              <span className="hidden xl:inline text-xs font-semibold whitespace-nowrap">Pharmacist</span>
              <span className="w-2 h-2 rounded-full bg-[#16A34A] absolute -top-0.5 -right-0.5 xl:static shrink-0" />
            </button>

            <button
              onClick={handleCartClick}
              className="flex items-center gap-2 px-2.5 sm:px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-500 text-white font-bold shadow-lg shadow-blue-950/60 border border-[#60A5FA]/40 transition-all cursor-pointer relative group shrink-0"
              aria-label="Open Basket"
            >
              <div className="relative">
                <ShoppingBag className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-white group-hover:scale-105 transition-transform" />
                {totalCartCount > 0 && (
                  <span className="absolute -top-2 -right-2 bg-[#101827] text-[#60A5FA] border border-[#60A5FA] font-bold text-[10px] min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center shadow">
                    {totalCartCount}
                  </span>
                )}
              </div>
              <span className="hidden sm:inline text-xs font-bold whitespace-nowrap">
                {totalCartValue > 0 ? `£${totalCartValue.toFixed(2)}` : 'Basket'}
              </span>
            </button>

            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl bg-[#172339] border border-slate-700 text-slate-200 hover:text-white hover:border-[#60A5FA] cursor-pointer"
              aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Search Bar with Live Dropdown */}
        <div ref={mobileSearchRef} className="mt-2.5 md:hidden relative">
          <div className="relative w-full">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                updateSearchQuery(e.target.value);
                setIsSearchOpen(true);
              }}
              onFocus={() => setIsSearchOpen(true)}
              placeholder="Search Zopiclone, Diazepam, Modafinil..."
              className="w-full bg-[#172339] border border-slate-700 rounded-xl pl-9 pr-9 py-2.5 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-[#60A5FA]"
            />
            <Search className="w-4 h-4 text-[#60A5FA] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            {searchQuery && (
              <button
                type="button"
                onClick={() => updateSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          {isSearchOpen && searchQuery.trim() !== '' && renderSearchDropdown()}
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {isMobileMenuOpen && (
        <div className="lg:hidden bg-[#0c1322] border-t border-slate-800 px-4 py-3 space-y-1.5 max-h-[75vh] overflow-y-auto shadow-2xl">
          <button
            onClick={() => { setActiveTab('home'); setIsMobileMenuOpen(false); }}
            className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
              activeTab === 'home' ? 'bg-[#2563EB]/20 text-[#60A5FA] border border-[#60A5FA]/30' : 'text-slate-200 hover:bg-slate-800/70'
            }`}
          >
            Home
          </button>
          <button
            onClick={() => { setActiveTab('shop'); setIsMobileMenuOpen(false); }}
            className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
              activeTab === 'shop' ? 'bg-[#2563EB]/20 text-[#60A5FA] border border-[#60A5FA]/30' : 'text-slate-200 hover:bg-slate-800/70'
            }`}
          >
            All Products
          </button>
          <button
            onClick={() => { setActiveTab('categories'); setIsMobileMenuOpen(false); }}
            className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
              activeTab === 'categories' ? 'bg-[#2563EB]/20 text-[#60A5FA] border border-[#60A5FA]/30' : 'text-slate-200 hover:bg-slate-800/70'
            }`}
          >
            Categories &amp; Conditions
          </button>
          <button
            onClick={() => { setActiveTab('track-order'); setIsMobileMenuOpen(false); }}
            className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
              activeTab === 'track-order' || activeTab === 'tracking' ? 'bg-[#2563EB]/20 text-[#60A5FA] border border-[#60A5FA]/30' : 'text-slate-200 hover:bg-slate-800/70'
            }`}
          >
            <Truck className="w-4 h-4 text-[#60A5FA]" />
            Track Parcel Status
          </button>
          <button
            onClick={() => { setActiveTab('auto-refill'); setIsMobileMenuOpen(false); }}
            className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
              activeTab === 'auto-refill' ? 'bg-[#2563EB]/20 text-[#60A5FA] border border-[#60A5FA]/30' : 'text-slate-200 hover:bg-slate-800/70'
            }`}
          >
            <RotateCcw className="w-4 h-4 text-[#60A5FA]" />
            Auto-Refill &amp; Save
          </button>
          <button
            onClick={() => { setActiveTab('reviews'); setIsMobileMenuOpen(false); }}
            className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
              activeTab === 'reviews' ? 'bg-[#2563EB]/20 text-[#60A5FA] border border-[#60A5FA]/30' : 'text-slate-200 hover:bg-slate-800/70'
            }`}
          >
            <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
            Verified Customer Reviews
          </button>
          <button
            onClick={() => { setActiveTab('support'); setIsMobileMenuOpen(false); }}
            className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
              activeTab === 'support' || activeTab === 'faq' ? 'bg-[#2563EB]/20 text-[#60A5FA] border border-[#60A5FA]/30' : 'text-slate-200 hover:bg-slate-800/70'
            }`}
          >
            <HelpCircle className="w-4 h-4 text-[#60A5FA]" />
            FAQ &amp; Support
          </button>

          <div className="pt-2 mt-2 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-2">
            <a
              href="https://wa.me/message/DCDJEBZXRXSHJ1"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setIsMobileMenuOpen(false)}
              className="w-full px-3.5 py-2.5 rounded-xl text-emerald-300 bg-[#16A34A]/15 hover:bg-[#16A34A]/25 border border-[#16A34A]/40 text-sm font-semibold flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-[#25D366]" />
                <span>WhatsApp: 07877 180391</span>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#16A34A]/25 text-emerald-200 font-mono">
                Online
              </span>
            </a>
            <a
              href="https://t.me/bossofbenzoo"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setIsMobileMenuOpen(false)}
              className="w-full px-3.5 py-2.5 rounded-xl text-[#60A5FA] bg-[#2563EB]/15 hover:bg-[#2563EB]/25 border border-[#60A5FA]/35 text-sm font-semibold flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <Send className="w-4 h-4 text-[#60A5FA]" />
                <span>Telegram: @bossofbenzoo</span>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#2563EB]/25 text-blue-200 font-mono">
                Direct
              </span>
            </a>
          </div>
        </div>
      )}
    </header>
  );
};

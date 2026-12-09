import React, { useState } from 'react';
import { 
  Pill, 
  Star, 
  ShoppingBag, 
  Eye, 
  Check, 
  ShieldCheck, 
  Sparkles, 
  MessageCircle, 
  Truck, 
  Flame,
  Share2,
  ExternalLink
} from 'lucide-react';
import { MedicineProduct, ProductPackOption } from '../types';

interface ProductCardProps {
  product: MedicineProduct;
  onAddToCart: (product: MedicineProduct, selectedPack: ProductPackOption, quantity: number) => void;
  onQuickView: (product: MedicineProduct) => void;
  hidePrice?: boolean;
  hideStockCount?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onAddToCart,
  onQuickView,
  hidePrice = false,
  hideStockCount = false
}) => {
  const defaultPack = product.packOptions?.find(p => p.popular) || product.packOptions?.[0];
  const [selectedPack, setSelectedPack] = useState<ProductPackOption>(defaultPack);
  const [isAdded, setIsAdded] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  React.useEffect(() => {
    if (product?.packOptions?.length) {
      const match = product.packOptions.find(p => p.id === selectedPack?.id) || 
                    product.packOptions.find(p => p.popular) || 
                    product.packOptions[0];
      setSelectedPack(match);
    }
  }, [product]);

  const activePack = selectedPack || defaultPack;

  const handleAdd = () => {
    if (activePack) {
      onAddToCart(product, activePack, 1);
      setIsAdded(true);
      setTimeout(() => setIsAdded(false), 1800);
    }
  };

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const url = `${window.location.origin}/?med=${product.id}`;
      navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch (err) {
      console.error(err);
    }
  };

  const whatsappMessage = encodeURIComponent(
    `Hello PureSleep Pharma, I would like to order:\n- ${product.name} (${activePack?.label || 'Pack'})\n- Price: £${(activePack?.price || 0).toFixed(2)}\n\nPlease provide payment and next-day delivery details.`
  );

  return (
    <div 
      className="bg-[#172339] border border-slate-800 hover:border-[#60A5FA]/60 rounded-2xl p-4 sm:p-5 flex flex-col justify-between transition-all duration-200 hover:shadow-xl hover:shadow-blue-950/40 group relative min-w-0"
      itemScope
      itemType="https://schema.org/Drug"
    >
      
      {/* Top Badges & Share button */}
      <div>
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#101827] text-[#60A5FA] border border-slate-700/80 uppercase tracking-wider truncate max-w-full">
              {product.category}
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#2563EB]/20 text-[#60A5FA] border border-[#60A5FA]/30 whitespace-nowrap">
              {product.strength}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {!product.inStock ? (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 flex items-center gap-1 whitespace-nowrap">
                Out of Stock
              </span>
            ) : product.badge ? (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#2563EB]/20 text-[#60A5FA] border border-[#60A5FA]/30 flex items-center gap-1 whitespace-nowrap">
                <Sparkles className="w-2.5 h-2.5" />
                {product.badge}
              </span>
            ) : null}
            <button
              onClick={handleShare}
              className="p-1.5 rounded-lg bg-[#101827] hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-700 transition-colors cursor-pointer text-[10px] flex items-center gap-0.5"
              title="Copy Medication Share Link"
            >
              {copiedLink ? (
                <Check className="w-3 h-3 text-[#16A34A]" />
              ) : (
                <Share2 className="w-3 h-3" />
              )}
            </button>
          </div>
        </div>

        {/* Product Visual Icon & Image Thumbnail */}
        <div 
          onClick={() => onQuickView(product)}
          className="w-full h-40 sm:h-36 rounded-xl bg-gradient-to-br from-[#1d2d4a] to-[#101827] border border-slate-700/70 flex flex-col items-center justify-center p-3 relative overflow-hidden group-hover:border-[#60A5FA]/50 transition-colors cursor-pointer"
        >
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain p-1 group-hover:scale-105 transition-transform duration-200"
              onError={(e) => {
                (e.currentTarget as HTMLElement).style.display = 'none';
              }}
            />
          ) : (
            <>
              <div className="w-12 h-12 rounded-full bg-[#2563EB]/15 border border-[#60A5FA]/30 flex items-center justify-center text-[#60A5FA] group-hover:scale-110 transition-transform">
                <Pill className="w-6 h-6" />
              </div>
              <span className="text-[11px] font-semibold text-slate-300 mt-2 text-center line-clamp-1">
                {product.format} • {product.activeIngredient}
              </span>
              <span className="text-[10px] text-[#60A5FA] flex items-center gap-1 mt-0.5">
                <Truck className="w-3 h-3" /> Next-Day Royal Mail 24
              </span>
            </>
          )}

          {/* Out of Stock Overlay */}
          {!product.inStock && (
            <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-[2px] flex items-center justify-center z-10">
              <span className="px-3 py-1 rounded-lg bg-rose-950/90 border border-rose-500/60 text-rose-300 text-xs font-extrabold uppercase tracking-wider shadow-lg">
                Out of Stock
              </span>
            </div>
          )}

          {/* Quick View Button Overlay (desktop hover only so mobile tap opens immediately) */}
          <div className="hidden sm:flex absolute inset-0 bg-[#101827]/80 backdrop-blur-xs items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-20">
            <span className="px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-bold flex items-center gap-1 shadow-lg">
              <Eye className="w-3.5 h-3.5" /> Quick View & Info
            </span>
          </div>
        </div>

        {/* Product Title & Ratings */}
        <div className="mt-3.5 sm:mt-4">
          <div className="flex items-center gap-1 text-xs text-amber-400 mb-1">
            <div className="flex">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-3 h-3 fill-amber-400" />
              ))}
            </div>
            <span className="text-white font-bold ml-1">{product.rating}</span>
            <span className="text-slate-400 text-[11px]">({product.reviewCount})</span>
          </div>

          <h3 
            onClick={() => onQuickView(product)}
            className="text-base font-bold text-white font-serif-heading hover:text-[#60A5FA] transition-colors cursor-pointer line-clamp-1"
            itemProp="name"
          >
            {product.name}
          </h3>

          <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed" itemProp="description">
            {product.description}
          </p>
        </div>

        {/* Strip Info & Multi-Pack Selector Pills */}
        <div className="mt-4 pt-3 border-t border-slate-700/70">
          <div className="flex items-center justify-between gap-2 mb-2">
            <label className="text-[11px] font-bold text-[#60A5FA] uppercase tracking-wider block truncate">
              Select Strips / Pack:
            </label>
            <span className="text-[10px] text-slate-300 font-medium bg-[#101827] px-1.5 py-0.5 rounded border border-slate-700 whitespace-nowrap shrink-0">
              {product.stripSize || `${product.unitsPerStrip || 10} Units/Strip`}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {(product.packOptions || []).map((pack) => {
              const isSelected = activePack?.id === pack.id;
              const stripLabel = pack.id === 'sedil-500box'
                ? '1 Box (500 Pcs)'
                : (pack.stripsCount 
                  ? `${pack.stripsCount} Strip${pack.stripsCount > 1 ? 's' : ''}`
                  : `${pack.tabletsCount} Tab`);
              return (
                <button
                  key={pack.id}
                  onClick={() => setSelectedPack(pack)}
                  className={`p-2 rounded-lg text-left transition-all text-xs border relative cursor-pointer min-w-0 ${
                    isSelected
                      ? 'bg-[#2563EB]/20 border-[#60A5FA] text-white shadow-sm ring-1 ring-[#60A5FA]/50'
                      : 'bg-[#101827] border-slate-800 text-slate-300 hover:border-[#60A5FA]/60 hover:text-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 min-w-0">
                    <span className="font-semibold text-[11px] truncate min-w-0">{stripLabel}</span>
                    {!hidePrice && (
                      <span className="font-bold text-[#60A5FA] text-[11px] shrink-0">£{pack.price.toFixed(2)}</span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-1 mt-0.5 min-w-0">
                    <span className="text-[9px] text-slate-400 truncate">{pack.tabletsCount} Units</span>
                    {pack.bonusLabel ? (
                      <span className="text-[9px] text-fuchsia-300 font-bold shrink-0">
                        {pack.bonusLabel}
                      </span>
                    ) : pack.freeDelivery ? (
                      <span className="text-[9px] text-[#4ade80] font-bold shrink-0">
                        Free Del
                      </span>
                    ) : pack.discountPercentage && pack.discountPercentage > 0 ? (
                      <span className="text-[9px] text-amber-300 font-bold shrink-0">
                        Save {pack.discountPercentage}%
                      </span>
                    ) : (
                      <span className="text-[9px] text-slate-500 shrink-0">Standard</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Pricing & CTA Actions */}
      <div className="mt-4 sm:mt-5 pt-3 border-t border-slate-700/70">
        <div className="flex items-baseline justify-between gap-2 mb-3">
          <div className="min-w-0">
            {hidePrice ? (
              <span className="text-sm font-bold text-[#60A5FA]">Contact for Price</span>
            ) : (
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-extrabold text-white">
                  £{(activePack?.price ?? product.basePrice ?? 0).toFixed(2)}
                </span>
                {activePack?.originalPrice && activePack.originalPrice > (activePack.price ?? 0) && (
                  <span className="text-xs text-slate-500 line-through">
                    £{activePack.originalPrice.toFixed(2)}
                  </span>
                )}
              </div>
            )}
            <span className="text-[10px] text-slate-400 block truncate">
              Selected: {activePack?.label || 'Standard Pack'}
            </span>
          </div>

          {product.inStock ? (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#16A34A]/15 text-[#4ade80] border border-[#16A34A]/40 flex items-center gap-1 whitespace-nowrap shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]"></span>
              {hideStockCount ? 'Available' : `In Stock (${product.stockCount ?? 0})`}
            </span>
          ) : (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-950/60 text-rose-300 border border-rose-800/60 flex items-center gap-1 whitespace-nowrap shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-400"></span> Out of Stock
            </span>
          )}
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-5 gap-2">
          <button
            onClick={product.inStock && activePack ? handleAdd : undefined}
            disabled={!product.inStock || !activePack}
            className={`col-span-4 py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all shadow-md ${
              !product.inStock || !activePack
                ? 'bg-slate-800/80 text-slate-400 border border-slate-700 cursor-not-allowed'
                : isAdded
                ? 'bg-[#16A34A] text-white font-bold cursor-pointer'
                : 'bg-[#2563EB] hover:bg-blue-500 active:scale-[0.99] text-white font-bold cursor-pointer shadow-blue-900/30'
            }`}
          >
            {!product.inStock ? (
              <>Out of Stock</>
            ) : isAdded ? (
              <>
                <Check className="w-4 h-4" /> Added to Basket
              </>
            ) : (
              <>
                <ShoppingBag className="w-4 h-4" /> Add to Basket
              </>
            )}
          </button>

          <a
            href={`https://wa.me/447460611908?text=${whatsappMessage}`}
            target="_blank"
            rel="noopener noreferrer"
            title="Fast Order via WhatsApp: 07460 611908"
            className="col-span-1 p-2.5 rounded-xl bg-[#101827] hover:bg-[#16A34A]/20 border border-slate-700 hover:border-[#16A34A]/60 text-[#4ade80] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
          </a>
        </div>
      </div>

    </div>
  );
};

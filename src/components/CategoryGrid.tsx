import React from 'react';
import { 
  Moon, 
  HeartHandshake, 
  Activity, 
  Brain, 
  ShieldAlert, 
  Flame, 
  Sparkles, 
  Smile, 
  Wind,
  Layers
} from 'lucide-react';
import { ProductCategory, MedicineProduct } from '../types';

interface CategoryGridProps {
  products?: MedicineProduct[];
  selectedCategory: ProductCategory | 'All';
  onSelectCategory: (category: ProductCategory | 'All') => void;
}

export const CategoryGrid: React.FC<CategoryGridProps> = ({
  products = [],
  selectedCategory,
  onSelectCategory
}) => {
  const categories: { name: ProductCategory; icon: React.ReactNode; description: string; popular?: boolean }[] = [
    {
      name: 'Sleep Aids',
      icon: <Moon className="w-5 h-5" />,
      description: 'Zopiclone (7.5mg, 10mg, 20mg), Zolpidem, Nitrazepam & Midazolam',
      popular: true
    },
    {
      name: 'Anxiety & Calm',
      icon: <HeartHandshake className="w-5 h-5" />,
      description: 'Diazepam (Sedil, Esium Diaz, Elipam, Bensedin), Clonazepam, Xanax, Lorazepam & Pregabalin',
      popular: true
    },
    {
      name: 'Pain Relief',
      icon: <Activity className="w-5 h-5" />,
      description: 'OxyContin 80mg, Tramadol 100mg & Pain O Soma (Carisoprodol 350mg/500mg)',
      popular: true
    },
    {
      name: 'Nootropics & Focus',
      icon: <Brain className="w-5 h-5" />,
      description: 'Modafinil 200mg & Ritalin 10mg (Methylphenidate)',
      popular: true
    }
  ];

  return (
    <section className="py-6 sm:py-8 bg-[#101827] border-b border-slate-800/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5 sm:mb-6">
          <div>
            <span className="text-xs font-semibold text-[#60A5FA] uppercase tracking-widest">
              Clinical Specialities
            </span>
            <h2 className="text-xl sm:text-3xl font-bold text-white font-serif-heading">
              Shop by Medical Category
            </h2>
          </div>
          <button
            onClick={() => onSelectCategory('All')}
            className={`self-start sm:self-auto text-xs font-semibold px-3.5 py-2 rounded-lg border transition-all cursor-pointer whitespace-nowrap ${
              selectedCategory === 'All'
                ? 'bg-[#2563EB] text-white border-[#60A5FA] font-bold shadow-md shadow-blue-900/40'
                : 'text-slate-200 border-slate-700 hover:border-[#60A5FA] bg-[#172339]'
            }`}
          >
            View All Categories ({products.length})
          </button>
        </div>

        {/* Category Cards Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
          {categories.map((cat) => {
            const count = products.filter(p => p.category === cat.name).length;
            const isSelected = selectedCategory === cat.name;

            return (
              <button
                key={cat.name}
                onClick={() => onSelectCategory(cat.name)}
                className={`p-3 sm:p-4 rounded-xl text-left transition-all relative overflow-hidden group cursor-pointer border ${
                  isSelected
                    ? 'bg-gradient-to-br from-[#1b2d4d] to-[#172339] border-[#60A5FA] shadow-lg shadow-blue-950/60 ring-1 ring-[#60A5FA]/40'
                    : 'bg-[#172339] border-slate-800 hover:border-[#60A5FA]/60 hover:bg-[#1c2b45]'
                }`}
              >
                {cat.popular && (
                  <span className="absolute top-2 right-2 text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#2563EB]/20 text-[#60A5FA] border border-[#60A5FA]/30 uppercase tracking-wider">
                    Popular
                  </span>
                )}

                <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center mb-2.5 sm:mb-3 transition-colors ${
                  isSelected 
                    ? 'bg-[#2563EB] text-white' 
                    : 'bg-[#101827] text-[#60A5FA] group-hover:bg-[#2563EB]/20 group-hover:text-white border border-slate-700/80'
                }`}>
                  {cat.icon}
                </div>

                <h3 className="text-xs sm:text-sm font-bold text-white group-hover:text-[#60A5FA] transition-colors leading-snug">
                  {cat.name}
                </h3>
                <p className="text-[11px] sm:text-xs text-slate-400 mt-1 line-clamp-2 sm:line-clamp-1">
                  {cat.description}
                </p>

                <div className="mt-2.5 sm:mt-3 flex items-center justify-between text-[11px] text-[#60A5FA] font-medium">
                  <span>{count} Treatments</span>
                  <span className="text-[#60A5FA] group-hover:translate-x-1 transition-transform">→</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

import { ShoppingBag } from 'lucide-react';
import type { UserAccount } from '../types/store';

interface HeaderProps {
  bagCount: number;
  activeCategory: string;
  user: UserAccount | null;
  onSelectCategory: (slug: string) => void;
  onOpenBag: () => void;
  onOpenTracker: () => void;
  onOpenAuth: () => void;
}

export function Header({
  bagCount,
  activeCategory,
  user,
  onSelectCategory,
  onOpenBag,
  onOpenTracker,
  onOpenAuth,
}: HeaderProps) {
  const scrollToCollection = (categorySlug: string) => {
    onSelectCategory(categorySlug);
    const el = document.getElementById('collection');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const firstName = user?.name.split(' ')[0];

  return (
    <header className="sticky top-0 z-30 bg-[#FFFFFF] border-b border-[#EAEAEC] shadow-[0_2px_10px_rgba(40,44,63,0.04)]">
      <div className="max-w-[1360px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#282C3F] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF3F6C]"
        >
          Atelier Nord
        </a>

        {/* Zone 2: 5 concise single-line Myntra-style department & account links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-7 text-xs font-bold uppercase tracking-wider text-[#282C3F]">
          <button
            type="button"
            onClick={() => scrollToCollection('dresses')}
            className={`whitespace-nowrap shrink-0 py-5 transition-colors border-b-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF3F6C] ${
              activeCategory === 'dresses'
                ? 'text-[#FF3F6C] border-[#FF3F6C]'
                : 'border-transparent hover:text-[#FF3F6C]'
            }`}
          >
            Dresses
          </button>
          <button
            type="button"
            onClick={() => scrollToCollection('electronics')}
            className={`whitespace-nowrap shrink-0 py-5 transition-colors border-b-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF3F6C] ${
              activeCategory === 'electronics'
                ? 'text-[#FF3F6C] border-[#FF3F6C]'
                : 'border-transparent hover:text-[#FF3F6C]'
            }`}
          >
            Electronics
          </button>
          <button
            type="button"
            onClick={() => scrollToCollection('living')}
            className={`whitespace-nowrap shrink-0 py-5 transition-colors border-b-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF3F6C] ${
              activeCategory === 'living'
                ? 'text-[#FF3F6C] border-[#FF3F6C]'
                : 'border-transparent hover:text-[#FF3F6C]'
            }`}
          >
            Living
          </button>
          <button
            type="button"
            onClick={onOpenTracker}
            className="whitespace-nowrap shrink-0 py-5 transition-colors border-b-2 border-transparent hover:text-[#FF3F6C] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF3F6C]"
          >
            Track Order
          </button>
          <button
            type="button"
            onClick={onOpenAuth}
            className="whitespace-nowrap shrink-0 py-5 transition-colors border-b-2 border-transparent text-[#FF3F6C] hover:text-[#282C3F] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF3F6C]"
          >
            {firstName ? `Profile (${firstName})` : 'Sign In'}
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenBag}
            aria-label={`Open shopping bag, ${bagCount} items`}
            className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] bg-[#FF3F6C] text-white text-xs font-bold uppercase tracking-wider rounded-sm hover:bg-[#E72756] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#282C3F]"
          >
            <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="tabular-nums">Bag ({bagCount})</span>
          </button>
        </div>
      </div>
    </header>
  );
}

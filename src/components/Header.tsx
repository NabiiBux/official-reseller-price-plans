import { ClipboardList, Layers } from 'lucide-react';
import { CategoryType } from '../types/catalog';

interface HeaderProps {
  companyName: string;
  activeCategory: CategoryType | 'All';
  onSelectCategory: (cat: CategoryType | 'All') => void;
  quoteSeatCount: number;
  quoteItemCount: number;
  onOpenQuote: () => void;
}

const NAV_LINKS: Array<{
  label: string;
  category?: CategoryType | 'All';
  anchorId: string;
}> = [
  { label: 'All Solutions', category: 'All', anchorId: 'catalog-results' },
  { label: 'Google Workspace', category: 'Google Workspace', anchorId: 'catalog-results' },
  { label: 'Microsoft 365', category: 'Microsoft 365', anchorId: 'catalog-results' },
  { label: 'Terms Guide', anchorId: 'licensing-guide' },
  { label: 'Contact Us', anchorId: 'contact-us' },
];

export function Header({
  companyName,
  activeCategory,
  onSelectCategory,
  quoteSeatCount,
  quoteItemCount,
  onOpenQuote,
}: HeaderProps) {
  const handleNavClick = (item: (typeof NAV_LINKS)[number]) => {
    if (item.category !== undefined) {
      onSelectCategory(item.category);
    }
    const el = document.getElementById(item.anchorId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => {
            onSelectCategory('All');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="flex shrink-0 items-center gap-2.5 text-left focus:outline-none"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 via-emerald-500 to-red-600 text-white shadow-xs">
            <Layers className="h-4 w-4" strokeWidth={2.2} />
          </span>
          <span className="font-display text-base font-bold tracking-tight text-slate-900 sm:text-lg whitespace-nowrap">
            {companyName}
          </span>
        </button>

        {/* Zone 2: Desktop Primary Navigation (5 single-line links) */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 lg:flex"
        >
          {NAV_LINKS.map((item) => {
            const isActive =
              item.category !== undefined && activeCategory === item.category;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavClick(item)}
                className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary CTA */}
        <button
          type="button"
          onClick={onOpenQuote}
          className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
        >
          <ClipboardList className="h-4 w-4" />
          <span>Plan Request</span>
          <span className="tabular-nums rounded bg-white/15 px-1.5 py-0.5 font-mono text-xs font-semibold text-white">
            {quoteItemCount > 0 ? `${quoteItemCount} (${quoteSeatCount})` : '0'}
          </span>
        </button>
      </div>

      {/* Tablet / Mobile Secondary Horizontal Nav Strip */}
      <nav
        aria-label="Mobile navigation"
        className="flex items-center gap-1 overflow-x-auto border-t border-slate-100 px-4 py-2 lg:hidden"
      >
        {NAV_LINKS.map((item) => {
          const isActive =
            item.category !== undefined && activeCategory === item.category;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => handleNavClick(item)}
              className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}

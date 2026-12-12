import {
  ArrowUp,
  Check,
  ChevronDown,
  Globe,
  LayoutGrid,
  Link2,
  List,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  CategoryType,
  GroupedProduct,
  ProductVariant,
  QuoteItem,
  ResellerSettings,
  SegmentType,
} from '../types/catalog';
import { getCategoryTheme } from '../utils/categoryTheme';
import { matchesCatalogQuery } from '../utils/csvParser';
import { getCustomerUnitPrice } from '../utils/pricing';
import { PopularSpotlight } from './PopularSpotlight';
import { ProductListRow } from './ProductListRow';
import { ProductRowCard } from './ProductRowCard';

interface CatalogBrowserProps {
  products: GroupedProduct[];
  companyName: string;
  welcomeNote: string;
  websiteUrl: string;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedCategory: CategoryType | 'All';
  onCategoryChange: (cat: CategoryType | 'All') => void;
  selectedSegment: SegmentType | 'All';
  onSegmentChange: (seg: SegmentType | 'All') => void;
  selectedFamily: string;
  onFamilyChange: (fam: string) => void;
  pricingSettings: Pick<ResellerSettings, 'pricingBasis' | 'markupPercent'>;
  resellerMode: boolean;
  quoteItems: QuoteItem[];
  onAddOrUpdate: (product: GroupedProduct, variant: ProductVariant, delta: number) => void;
  onOpenDetail: (product: GroupedProduct, variant: ProductVariant) => void;
  onCopyProductLink: (variant: ProductVariant) => void;
  onCopyFilteredViewLink: () => void;
}

const SEGMENTS: Array<SegmentType | 'All'> = [
  'Commercial',
  'Education',
  'Nonprofit',
  'Government (GCC)',
  'Extended Term (EST)',
  'All',
];

const CATEGORIES: Array<CategoryType | 'All'> = [
  'All',
  'Google Workspace',
  'Microsoft 365',
  'Dynamics 365',
  'Power Platform',
  'Azure & Virtual Desktop',
  'Windows, Server & Perpetual',
  'Security & Backup',
  'Business Apps & Voice',
];

const QUICK_SEARCHES = [
  { label: 'Google Workspace Starter', query: 'Google Workspace Business Starter' },
  { label: 'Google Workspace Standard', query: 'Google Workspace Business Standard' },
  { label: 'M365 Business Basic', query: 'Business Basic' },
  { label: 'M365 Business Standard', query: 'Business Standard' },
  { label: 'M365 Business Premium', query: 'Business Premium' },
  { label: 'Copilot', query: 'Copilot' },
  { label: 'Exchange Online', query: 'Exchange Online' },
  { label: 'Defender', query: 'Defender' },
];

type SortOption = 'featured' | 'name-asc' | 'price-asc' | 'price-desc';
type ViewMode = 'grid' | 'list';

const PAGE_SIZE = 36;

export function CatalogBrowser({
  products,
  companyName,
  welcomeNote,
  websiteUrl,
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  selectedSegment,
  onSegmentChange,
  selectedFamily,
  onFamilyChange,
  pricingSettings,
  resellerMode,
  quoteItems,
  onAddOrUpdate,
  onOpenDetail,
  onCopyProductLink,
  onCopyFilteredViewLink,
}: CatalogBrowserProps) {
  const [billingFilter, setBillingFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [includeZeroPriced, setIncludeZeroPriced] = useState<boolean>(false);
  const [visibleLimit, setVisibleLimit] = useState<number>(PAGE_SIZE);
  const [copiedViewLink, setCopiedViewLink] = useState<boolean>(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(false);
  const [showScrollTop, setShowScrollTop] = useState<boolean>(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  // Desktop keyboard "/" shortcut to focus search & Scroll-to-Top button visibility
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    };

    const onScroll = () => {
      setShowScrollTop(window.scrollY > 520);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const scrollToCatalogTop = () => {
    const el = document.getElementById('catalog-results');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const trimmedQuery = searchQuery.trim();
  const isExactSkuQuery =
    trimmedQuery.length >= 4 && !trimmedQuery.includes(' ') && /[0-9]/.test(trimmedQuery);

  const baseMatchedProducts = useMemo(() => {
    return products.filter((product) => {
      if (selectedSegment !== 'All' && product.segment !== selectedSegment) {
        return false;
      }
      if (!includeZeroPriced && !isExactSkuQuery && product.isZeroPricedOnly) {
        return false;
      }
      if (trimmedQuery && !matchesCatalogQuery(product, trimmedQuery)) {
        return false;
      }
      return true;
    });
  }, [products, selectedSegment, includeZeroPriced, isExactSkuQuery, trimmedQuery]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<CategoryType | 'All', number>();
    counts.set('All', baseMatchedProducts.length);
    for (const cat of CATEGORIES) {
      if (cat !== 'All') counts.set(cat, 0);
    }
    for (const p of baseMatchedProducts) {
      counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
    }
    return counts;
  }, [baseMatchedProducts]);

  const availableFamilies = useMemo(() => {
    const famSet = new Set<string>();
    for (const p of baseMatchedProducts) {
      if (selectedCategory === 'All' || p.category === selectedCategory) {
        famSet.add(p.offerFamily);
      }
    }
    return Array.from(famSet).sort();
  }, [baseMatchedProducts, selectedCategory]);

  const filteredProducts = useMemo(() => {
    const list = baseMatchedProducts.filter((product) => {
      if (selectedCategory !== 'All' && product.category !== selectedCategory) {
        return false;
      }
      if (selectedFamily !== 'All' && product.offerFamily !== selectedFamily) {
        return false;
      }
      if (billingFilter !== 'All') {
        const hasCycle = product.variants.some(
          (v) => v.billingCycle.toLowerCase() === billingFilter.toLowerCase()
        );
        if (!hasCycle) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'name-asc') {
      sorted.sort((a, b) => a.baseName.localeCompare(b.baseName));
    } else if (sortBy === 'price-asc') {
      sorted.sort((a, b) => {
        const va = a.variants[0];
        const vb = b.variants[0];
        const pa = va ? getCustomerUnitPrice(va.srp, va.yourCost, pricingSettings) : 0;
        const pb = vb ? getCustomerUnitPrice(vb.srp, vb.yourCost, pricingSettings) : 0;
        return pa - pb;
      });
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => {
        const va = a.variants[0];
        const vb = b.variants[0];
        const pa = va ? getCustomerUnitPrice(va.srp, va.yourCost, pricingSettings) : 0;
        const pb = vb ? getCustomerUnitPrice(vb.srp, vb.yourCost, pricingSettings) : 0;
        return pb - pa;
      });
    } else {
      sorted.sort(
        (a, b) => b.popularityScore - a.popularityScore || a.baseName.localeCompare(b.baseName)
      );
    }
    return sorted;
  }, [
    baseMatchedProducts,
    selectedCategory,
    selectedFamily,
    billingFilter,
    sortBy,
    pricingSettings,
  ]);

  const visibleProducts = filteredProducts.slice(0, visibleLimit);
  const remainingCount = Math.max(0, filteredProducts.length - visibleProducts.length);

  const handleResetFilters = () => {
    onSearchChange('');
    onCategoryChange('All');
    onSegmentChange('Commercial');
    onFamilyChange('All');
    setBillingFilter('All');
    setSortBy('featured');
    setIncludeZeroPriced(false);
    setVisibleLimit(PAGE_SIZE);
  };

  const handleCopyView = () => {
    onCopyFilteredViewLink();
    setCopiedViewLink(true);
    setTimeout(() => setCopiedViewLink(false), 1800);
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    scrollToCatalogTop();
  };

  const showSpotlight =
    !trimmedQuery &&
    selectedCategory === 'All' &&
    selectedSegment === 'Commercial' &&
    selectedFamily === 'All' &&
    billingFilter === 'All';

  const hasActiveFilters =
    Boolean(searchQuery) ||
    selectedCategory !== 'All' ||
    selectedSegment !== 'Commercial' ||
    selectedFamily !== 'All' ||
    billingFilter !== 'All' ||
    includeZeroPriced;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-14 pt-6 sm:px-6 lg:px-8">
      {/* Bright, Colorful, Airy Storefront Hero + Single VIP Red Search Button */}
      <section className="relative mb-10 overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-sky-50 via-white to-emerald-50/75 p-6 shadow-xs sm:p-9">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-600 via-emerald-500 to-red-600"
        />

        <div className="relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 text-xs font-bold uppercase tracking-wider">
              <span className="inline-flex items-center gap-2 text-slate-800">
                <span
                  aria-hidden="true"
                  className="inline-grid h-4 w-4 grid-cols-2 gap-0.5"
                >
                  <span className="rounded-[1px] bg-red-500" />
                  <span className="rounded-[1px] bg-emerald-500" />
                  <span className="rounded-[1px] bg-blue-600" />
                  <span className="rounded-[1px] bg-amber-400" />
                </span>
                <span>{companyName}</span>
              </span>
              <span className="text-slate-300">·</span>
              <span className="text-emerald-700">Google Workspace</span>
              <span className="text-slate-400">&amp;</span>
              <span className="text-blue-700">Microsoft Cloud Partner</span>
            </div>

            {websiteUrl && (
              <a
                href={websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition-colors hover:text-blue-700"
              >
                <Globe className="h-3.5 w-3.5 text-blue-600" />
                <span>{websiteUrl.replace(/^https?:\/\//, '')}</span>
              </a>
            )}
          </div>

          <h1
            className="mt-3.5 max-w-3xl font-display font-extrabold tracking-tight text-slate-900"
            style={{ fontSize: 'clamp(1.75rem, 3.4vw, 2.55rem)', lineHeight: 1.15 }}
          >
            Microsoft 365 &amp; Google Workspace Pricing Portal
          </h1>
          <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            {welcomeNote}
          </p>

          {/* Search Input + Prominent VIP Red Search Button */}
          <form
            onSubmit={handleSearchSubmit}
            className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  setVisibleLimit(PAGE_SIZE);
                }}
                placeholder="Search any Google Workspace, Microsoft 365, Azure, Security plan or SKU..."
                className="w-full rounded-xl border border-slate-300 bg-white py-3.5 pl-12 pr-20 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : (
                <kbd className="pointer-events-none hidden lg:inline-block absolute right-3.5 top-1/2 -translate-y-1/2 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] text-slate-400">
                  /
                </kbd>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:flex-nowrap">
              <button
                type="submit"
                className="inline-flex flex-1 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-red-600 px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-red-600/25 transition-all hover:bg-red-700 active:scale-[0.99] sm:flex-initial"
              >
                <Search className="h-4 w-4" strokeWidth={2.5} />
                <span>Search Plans</span>
              </button>

              <button
                type="button"
                onClick={handleCopyView}
                className="inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-sm font-semibold text-slate-700 shadow-xs transition-colors hover:border-slate-400 hover:bg-slate-50"
              >
                {copiedViewLink ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-600" />
                    <span className="text-emerald-700">Link Copied</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-4 w-4 text-slate-500" />
                    <span>Share Link</span>
                  </>
                )}
              </button>
            </div>
          </form>

          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-semibold text-slate-500">
              Popular:
            </span>
            {QUICK_SEARCHES.map((item) => {
              const active =
                searchQuery.toLowerCase() === item.query.toLowerCase();
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    onSearchChange(active ? '' : item.query);
                    setVisibleLimit(PAGE_SIZE);
                  }}
                  className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50/60 hover:text-blue-800'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Popular Plans Spotlight */}
      {showSpotlight && (
        <PopularSpotlight
          products={products}
          pricingSettings={pricingSettings}
          resellerMode={resellerMode}
          quoteItems={quoteItems}
          onAddOrUpdate={onAddOrUpdate}
          onOpenDetail={onOpenDetail}
          onCopyProductLink={onCopyProductLink}
        />
      )}

      {/* Main Catalog Workspace: Sticky Desktop Sidebar + Grid/List */}
      <div
        id="catalog-results"
        className="scroll-mt-20 flex flex-col gap-6 lg:flex-row lg:items-start"
      >
        <div className="flex items-center justify-between lg:hidden">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Categories &amp; Segment</span>
            <ChevronDown
              className={`h-4 w-4 transition-transform ${mobileFiltersOpen ? 'rotate-180' : ''}`}
            />
          </button>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {filteredProducts.length} plans
          </span>
        </div>

        {/* Sticky Desktop Left Navigation Sidebar */}
        <aside
          className={`w-full shrink-0 space-y-5 lg:sticky lg:top-20 lg:block lg:w-64 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto ${
            mobileFiltersOpen ? 'block' : 'hidden'
          }`}
        >
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <h2 className="mb-3 font-display text-xs font-bold uppercase tracking-wider text-slate-500">
              Solution Categories
            </h2>
            <div className="space-y-1">
              {CATEGORIES.map((cat) => {
                const active = selectedCategory === cat;
                const count = categoryCounts.get(cat) ?? 0;
                const catTheme = cat !== 'All' ? getCategoryTheme(cat) : null;

                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      onCategoryChange(cat);
                      onFamilyChange('All');
                      setVisibleLimit(PAGE_SIZE);
                      scrollToCatalogTop();
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-sm transition-colors ${
                      active
                        ? 'bg-blue-50 font-semibold text-blue-900'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      {catTheme && (
                        <span
                          aria-hidden="true"
                          className={`h-2 w-2 shrink-0 rounded-full ${catTheme.accentBar}`}
                        />
                      )}
                      <span className="truncate">
                        {cat === 'All' ? 'All Categories' : cat}
                      </span>
                    </span>
                    <span className="font-mono text-xs text-slate-400 tabular-nums">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <h2 className="mb-3 font-display text-xs font-bold uppercase tracking-wider text-slate-500">
              License Segment
            </h2>
            <div className="space-y-1">
              {SEGMENTS.map((seg) => {
                const active = selectedSegment === seg;
                return (
                  <button
                    key={seg}
                    type="button"
                    onClick={() => {
                      onSegmentChange(seg);
                      onFamilyChange('All');
                      setVisibleLimit(PAGE_SIZE);
                      scrollToCatalogTop();
                    }}
                    className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-sm transition-colors ${
                      active
                        ? 'bg-emerald-50 font-semibold text-emerald-900'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    }`}
                  >
                    <span>{seg === 'All' ? 'All Segments' : seg}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Results Column */}
        <div className="min-w-0 flex-1">
          {/* Desktop Controls, View Switcher & Active Count */}
          <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  {filteredProducts.length}
                </span>
                <span>
                  {filteredProducts.length === 1 ? 'plan found' : 'plans found'}
                </span>
                {selectedSegment !== 'All' && (
                  <span className="text-slate-400">· {selectedSegment}</span>
                )}
                {selectedCategory !== 'All' && (
                  <span className="text-slate-400">· {selectedCategory}</span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  aria-label="Filter by product family"
                  value={selectedFamily}
                  onChange={(e) => {
                    onFamilyChange(e.target.value);
                    setVisibleLimit(PAGE_SIZE);
                  }}
                  className="max-w-[210px] rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
                >
                  <option value="All">All Product Families</option>
                  {availableFamilies.map((fam) => (
                    <option key={fam} value={fam}>
                      {fam}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by billing cycle"
                  value={billingFilter}
                  onChange={(e) => {
                    setBillingFilter(e.target.value);
                    setVisibleLimit(PAGE_SIZE);
                  }}
                  className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
                >
                  <option value="All">All Billing Cycles</option>
                  <option value="Monthly">Monthly Billing</option>
                  <option value="Yearly">Annual Billing</option>
                  <option value="Triennial">3-Year Billing</option>
                  <option value="One Time">One-Time Setup / License</option>
                </select>

                <select
                  aria-label="Sort plans"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
                >
                  <option value="featured">Sort: Featured Plans</option>
                  <option value="name-asc">Sort: Name (A–Z)</option>
                  <option value="price-asc">Sort: Price (Low to High)</option>
                  <option value="price-desc">Sort: Price (High to Low)</option>
                </select>

                {/* Desktop Grid / Compact List View Toggle */}
                <div
                  role="group"
                  aria-label="View layout"
                  className="hidden sm:inline-flex rounded-md border border-slate-300 bg-slate-50 p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    title="Card Grid View"
                    aria-label="Card Grid View"
                    className={`rounded px-2 py-1 text-xs transition-colors ${
                      viewMode === 'grid'
                        ? 'bg-white font-semibold text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    title="Compact Comparison List View"
                    aria-label="Compact Comparison List View"
                    className={`rounded px-2 py-1 text-xs transition-colors ${
                      viewMode === 'list'
                        ? 'bg-white font-semibold text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <List className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Active Removable Filter Chips */}
            {hasActiveFilters && (
              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-xs">
                <span className="font-medium text-slate-400">Active:</span>

                {trimmedQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchChange('')}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <span>Search: &ldquo;{trimmedQuery}&rdquo;</span>
                    <X className="h-3 w-3 text-slate-400" />
                  </button>
                )}

                {selectedCategory !== 'All' && (
                  <button
                    type="button"
                    onClick={() => {
                      onCategoryChange('All');
                      onFamilyChange('All');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 font-medium text-blue-800 hover:bg-blue-100"
                  >
                    <span>Category: {selectedCategory}</span>
                    <X className="h-3 w-3" />
                  </button>
                )}

                {selectedSegment !== 'Commercial' && (
                  <button
                    type="button"
                    onClick={() => onSegmentChange('Commercial')}
                    className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-medium text-emerald-800 hover:bg-emerald-100"
                  >
                    <span>Segment: {selectedSegment}</span>
                    <X className="h-3 w-3" />
                  </button>
                )}

                {selectedFamily !== 'All' && (
                  <button
                    type="button"
                    onClick={() => onFamilyChange('All')}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <span>Family: {selectedFamily}</span>
                    <X className="h-3 w-3 text-slate-400" />
                  </button>
                )}

                {billingFilter !== 'All' && (
                  <button
                    type="button"
                    onClick={() => setBillingFilter('All')}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <span>Billing: {billingFilter}</span>
                    <X className="h-3 w-3 text-slate-400" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="ml-auto inline-flex items-center gap-1 font-semibold text-blue-700 hover:text-blue-900"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Clear All</span>
                </button>
              </div>
            )}
          </div>

          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-500">
            <label className="inline-flex cursor-pointer items-center gap-2 select-none">
              <input
                type="checkbox"
                checked={includeZeroPriced}
                onChange={(e) => setIncludeZeroPriced(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
              <span>Include $0.00 activation / NFR / pay-as-you-go base SKUs</span>
            </label>
          </div>

          {visibleProducts.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
              <p className="font-display text-base font-semibold text-slate-900">
                No matching plans found
              </p>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
                Try clearing your search or switching Segment to{' '}
                <button
                  type="button"
                  onClick={() => onSegmentChange('All')}
                  className="font-semibold text-blue-700 underline underline-offset-2"
                >
                  All Segments
                </button>{' '}
                if you are looking for Education, Nonprofit, Government, or EST licenses.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-5 inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Show Commercial Catalog</span>
              </button>
            </div>
          ) : (
            <>
              {viewMode === 'list' ? (
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
                  {visibleProducts.map((product) => {
                    const matchedVariant = trimmedQuery
                      ? product.variants.find((v) =>
                          v.sku.toLowerCase().includes(trimmedQuery.toLowerCase())
                        )
                      : undefined;

                    return (
                      <ProductListRow
                        key={product.id}
                        product={product}
                        preferredVariantId={matchedVariant?.id}
                        pricingSettings={pricingSettings}
                        resellerMode={resellerMode}
                        quoteItems={quoteItems}
                        onAddOrUpdate={onAddOrUpdate}
                        onOpenDetail={onOpenDetail}
                        onCopyProductLink={onCopyProductLink}
                      />
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {visibleProducts.map((product) => {
                    const matchedVariant = trimmedQuery
                      ? product.variants.find((v) =>
                          v.sku.toLowerCase().includes(trimmedQuery.toLowerCase())
                        )
                      : undefined;

                    return (
                      <ProductRowCard
                        key={product.id}
                        product={product}
                        preferredVariantId={matchedVariant?.id}
                        pricingSettings={pricingSettings}
                        resellerMode={resellerMode}
                        quoteItems={quoteItems}
                        onAddOrUpdate={onAddOrUpdate}
                        onOpenDetail={onOpenDetail}
                        onCopyProductLink={onCopyProductLink}
                      />
                    );
                  })}
                </div>
              )}

              {remainingCount > 0 && (
                <div className="mt-8 flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
                    className="rounded-lg border border-slate-300 bg-white px-6 py-2.5 text-sm font-semibold text-slate-800 shadow-xs transition-colors hover:border-slate-400 hover:bg-slate-50"
                  >
                    Show {Math.min(PAGE_SIZE, remainingCount)} More Plans ({remainingCount}{' '}
                    remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Desktop / Mobile Back-to-Top Button */}
      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Scroll back to top"
          className="fixed bottom-6 right-6 z-20 inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-md transition-all hover:border-slate-400 hover:bg-slate-50"
        >
          <ArrowUp className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Top</span>
        </button>
      )}
    </div>
  );
}

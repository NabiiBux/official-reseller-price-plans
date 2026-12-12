import { Check, Eye, EyeOff, Link2, Sliders } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CatalogBrowser } from './components/CatalogBrowser';
import { ContactSection } from './components/ContactSection';
import { Header } from './components/Header';
import { LicensingGuide } from './components/LicensingGuide';
import { ProductDetailModal } from './components/ProductDetailModal';
import { QuoteDrawer } from './components/QuoteDrawer';
import { ResellerSettingsModal } from './components/ResellerSettingsModal';
import {
  CategoryType,
  GroupedProduct,
  ProductVariant,
  QuoteItem,
  ResellerSettings,
  SegmentType,
} from './types/catalog';
import { parseCatalogCsv } from './utils/csvParser';
import {
  buildShareUrl,
  clearCustomCsv,
  loadCustomCsv,
  loadResellerSettings,
  loadSavedQuoteSkuPairs,
  readUrlState,
  saveCustomCsv,
  saveQuoteSkuPairs,
  saveResellerSettings,
  syncBrowserUrl,
} from './utils/urlSync';

export default function App() {
  const initialUrl = useMemo(() => readUrlState(), []);

  const [csvText, setCsvText] = useState<string>('');
  const [customCsvMeta, setCustomCsvMeta] = useState<{
    fileName: string;
    updatedAt: string;
  } | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string>('');

  const [settings, setSettings] = useState<ResellerSettings>(() => loadResellerSettings());
  const [resellerMode, setResellerMode] = useState<boolean>(Boolean(initialUrl.reseller));

  const [searchQuery, setSearchQuery] = useState<string>(initialUrl.q ?? '');
  const [selectedCategory, setSelectedCategory] = useState<CategoryType | 'All'>(
    initialUrl.category ?? 'All'
  );
  const [selectedSegment, setSelectedSegment] = useState<SegmentType | 'All'>(
    initialUrl.segment ?? 'Commercial'
  );
  const [selectedFamily, setSelectedFamily] = useState<string>(initialUrl.family ?? 'All');

  const [quoteItems, setQuoteItems] = useState<QuoteItem[]>([]);
  const [quoteDrawerOpen, setQuoteDrawerOpen] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [detailTarget, setDetailTarget] = useState<{
    product: GroupedProduct;
    variant: ProductVariant;
  } | null>(null);
  const [toastMessage, setToastMessage] = useState<string>('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? '' : curr));
    }, 2400);
  };

  // Load CSV (custom localStorage override or bundled static file)
  const loadBundledCsv = async () => {
    setLoading(true);
    setLoadError('');
    try {
      const csvPath = `${import.meta.env.BASE_URL}assets/aistudio/gnb-mentor-llc_-_20261202_63624285.csv`;
      const res = await fetch(csvPath);
      if (!res.ok) {
        throw new Error(`Failed to load price list (${res.status})`);
      }
      const text = await res.text();
      setCsvText(text);
      setCustomCsvMeta(null);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to load product catalog.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const custom = loadCustomCsv();
    if (custom) {
      setCsvText(custom.csv);
      setCustomCsvMeta({ fileName: custom.fileName, updatedAt: custom.updatedAt });
      setLoading(false);
    } else {
      void loadBundledCsv();
    }
  }, []);

  // Parse CSV into grouped products & fast SKU lookup
  const catalog = useMemo(() => {
    if (!csvText) {
      return {
        products: [],
        rawRows: [],
        skuIndex: new Map<string, { product: GroupedProduct; variant: ProductVariant }>(),
        summary: {
          totalRawRows: 0,
          totalGroupedProducts: 0,
          families: [],
          categories: [],
          segments: [],
        },
      };
    }
    return parseCatalogCsv(csvText);
  }, [csvText]);

  // Hydrate initial ?sku= and ?quote= URL params or saved quote items once catalog is ready
  useEffect(() => {
    if (catalog.products.length === 0) return;

    if (initialUrl.sku) {
      const match = catalog.skuIndex.get(initialUrl.sku.toLowerCase());
      if (match) {
        setDetailTarget({ product: match.product, variant: match.variant });
      }
    }

    const pairsToLoad = initialUrl.quotePairs ?? loadSavedQuoteSkuPairs();
    if (pairsToLoad.length > 0) {
      const hydrated: QuoteItem[] = [];
      for (const pair of pairsToLoad) {
        const match = catalog.skuIndex.get(pair.sku.toLowerCase());
        if (match) {
          hydrated.push({
            sku: match.variant.sku,
            variantId: match.variant.id,
            productId: match.product.id,
            baseName: match.product.baseName,
            offerName: match.variant.offerName,
            offerFamily: match.variant.offerFamily,
            billingLabel: match.variant.billingLabel,
            priceSuffix: match.variant.priceSuffix,
            commitmentTerm: match.variant.commitmentTerm,
            billingCycle: match.variant.billingCycle,
            srp: match.variant.srp,
            yourCost: match.variant.yourCost,
            currency: match.variant.currency,
            quantity: pair.qty,
          });
        }
      }
      if (hydrated.length > 0) {
        setQuoteItems(hydrated);
        if (initialUrl.quotePairs && initialUrl.quotePairs.length > 0) {
          setQuoteDrawerOpen(true);
        }
      }
    }
  }, [catalog, initialUrl]);

  // Keep browser URL synced with active filters
  useEffect(() => {
    syncBrowserUrl({
      q: searchQuery,
      category: selectedCategory,
      segment: selectedSegment,
      family: selectedFamily,
      sku: detailTarget?.variant.sku,
      resellerMode,
    });
  }, [searchQuery, selectedCategory, selectedSegment, selectedFamily, detailTarget, resellerMode]);

  // Persist quote items locally
  useEffect(() => {
    if (catalog.products.length > 0) {
      saveQuoteSkuPairs(quoteItems);
    }
  }, [quoteItems, catalog.products.length]);

  const toQuoteItem = (
    product: GroupedProduct,
    variant: ProductVariant,
    quantity: number
  ): QuoteItem => ({
    sku: variant.sku,
    variantId: variant.id,
    productId: product.id,
    baseName: product.baseName,
    offerName: variant.offerName,
    offerFamily: variant.offerFamily,
    billingLabel: variant.billingLabel,
    priceSuffix: variant.priceSuffix,
    commitmentTerm: variant.commitmentTerm,
    billingCycle: variant.billingCycle,
    srp: variant.srp,
    yourCost: variant.yourCost,
    currency: variant.currency,
    quantity,
  });

  const handleAddOrUpdateQuote = (
    product: GroupedProduct,
    variant: ProductVariant,
    delta: number
  ) => {
    setQuoteItems((prev) => {
      const idx = prev.findIndex((i) => i.sku === variant.sku);
      if (idx === -1) {
        if (delta <= 0) return prev;
        showToast(`Added ${product.baseName}`);
        return [...prev, toQuoteItem(product, variant, delta)];
      }
      const nextQty = prev[idx].quantity + delta;
      if (nextQty <= 0) {
        return prev.filter((i) => i.sku !== variant.sku);
      }
      const copy = [...prev];
      copy[idx] = { ...copy[idx], quantity: nextQty };
      return copy;
    });
  };

  const handleSetQuoteQuantity = (
    product: GroupedProduct,
    variant: ProductVariant,
    quantity: number
  ) => {
    const safeQty = Math.max(1, quantity);
    setQuoteItems((prev) => {
      const idx = prev.findIndex((i) => i.sku === variant.sku);
      if (idx === -1) {
        return [...prev, toQuoteItem(product, variant, safeQty)];
      }
      const copy = [...prev];
      copy[idx] = { ...copy[idx], quantity: safeQty };
      return copy;
    });
    showToast(`Updated ${product.baseName} (${safeQty})`);
  };

  const handleUpdateQtyBySku = (sku: string, quantity: number) => {
    setQuoteItems((prev) =>
      prev.map((item) =>
        item.sku === sku ? { ...item, quantity: Math.max(1, quantity) } : item
      )
    );
  };

  const handleRemoveBySku = (sku: string) => {
    setQuoteItems((prev) => prev.filter((item) => item.sku !== sku));
  };

  const handleCopyProductLink = (variant: ProductVariant) => {
    const url = buildShareUrl({ sku: variant.sku });
    navigator.clipboard?.writeText(url);
    showToast(`Copied customer link for ${variant.sku}`);
  };

  const handleCopyFilteredViewLink = () => {
    const url = buildShareUrl({
      q: searchQuery,
      category: selectedCategory,
      segment: selectedSegment,
      family: selectedFamily,
    });
    navigator.clipboard?.writeText(url);
    showToast('Copied customer catalog link');
  };

  const handleCopyCleanStorefrontLink = () => {
    const url = buildShareUrl({});
    navigator.clipboard?.writeText(url);
    showToast('Copied clean customer link (distributor costs hidden)');
  };

  const totalSeats = quoteItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header
        companyName={settings.companyName || 'GNB Mentor'}
        activeCategory={selectedCategory}
        onSelectCategory={(cat) => {
          setSelectedCategory(cat);
          setSelectedFamily('All');
        }}
        quoteSeatCount={totalSeats}
        quoteItemCount={quoteItems.length}
        onOpenQuote={() => setQuoteDrawerOpen(true)}
      />

      {/* Reseller-Only Toolbar (ONLY rendered when reseller explicitly activates Reseller Mode) */}
      {resellerMode && (
        <div className="border-b border-emerald-200 bg-emerald-50/90">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2 text-xs sm:px-6 lg:px-8">
            <div className="flex items-center gap-2 text-emerald-950">
              <Eye className="h-4 w-4 text-emerald-700" />
              <span className="font-semibold">
                Reseller Mode Active ({settings.markupPercent}% on{' '}
                {settings.pricingBasis === 'cost' ? 'Cost' : 'SRP'})
              </span>
              <span className="hidden text-emerald-800 sm:inline">
                · Distributor costs and profit margins are visible only to you.
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyCleanStorefrontLink}
                className="inline-flex items-center gap-1.5 rounded border border-emerald-300 bg-white px-2.5 py-1 font-semibold text-emerald-900 hover:bg-emerald-100"
              >
                <Link2 className="h-3.5 w-3.5" />
                <span>Copy Customer Link</span>
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="inline-flex items-center gap-1.5 rounded border border-emerald-300 bg-white px-2.5 py-1 font-semibold text-emerald-900 hover:bg-emerald-100"
              >
                <Sliders className="h-3.5 w-3.5" />
                <span>Settings &amp; CSV</span>
              </button>
              <button
                type="button"
                onClick={() => setResellerMode(false)}
                className="inline-flex items-center gap-1.5 rounded bg-emerald-800 px-2.5 py-1 font-semibold text-white hover:bg-emerald-900"
              >
                <EyeOff className="h-3.5 w-3.5" />
                <span>Customer View</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        {loading ? (
          <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
            <div className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white p-8" />
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
              <div className="h-80 animate-pulse rounded-lg border border-slate-200 bg-white" />
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:col-span-3">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-52 animate-pulse rounded-lg border border-slate-200 bg-white"
                  />
                ))}
              </div>
            </div>
          </div>
        ) : loadError ? (
          <div className="mx-auto max-w-xl px-4 py-16 text-center">
            <div className="rounded-xl border border-rose-200 bg-white p-8">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Unable to load pricing catalog
              </h2>
              <p className="mt-2 text-sm text-slate-600">{loadError}</p>
              <button
                type="button"
                onClick={() => void loadBundledCsv()}
                className="mt-5 rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
              >
                Retry Loading Catalog
              </button>
            </div>
          </div>
        ) : (
          <>
            <CatalogBrowser
              products={catalog.products}
              companyName={settings.companyName || 'GNB Mentor'}
              welcomeNote={settings.welcomeNote}
              websiteUrl={settings.websiteUrl}
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              selectedCategory={selectedCategory}
              onCategoryChange={setSelectedCategory}
              selectedSegment={selectedSegment}
              onSegmentChange={setSelectedSegment}
              selectedFamily={selectedFamily}
              onFamilyChange={setSelectedFamily}
              pricingSettings={{
                pricingBasis: settings.pricingBasis,
                markupPercent: settings.markupPercent,
              }}
              resellerMode={resellerMode}
              quoteItems={quoteItems}
              onAddOrUpdate={handleAddOrUpdateQuote}
              onOpenDetail={(product, variant) =>
                setDetailTarget({ product, variant })
              }
              onCopyProductLink={handleCopyProductLink}
              onCopyFilteredViewLink={handleCopyFilteredViewLink}
            />
            <LicensingGuide />
            <ContactSection settings={settings} />
          </>
        )}
      </main>

      {/* Clean Partner Footer */}
      <footer className="border-t border-slate-200 bg-white text-slate-600">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-slate-900">
              {settings.companyName || 'GNB Mentor'}
            </span>
            <span className="text-slate-300">·</span>
            <span>Google Workspace &amp; Microsoft Cloud Reseller</span>
            {settings.email && (
              <>
                <span className="text-slate-300">·</span>
                <a
                  href={`mailto:${settings.email}`}
                  className="text-blue-700 hover:underline"
                >
                  {settings.email}
                </a>
              </>
            )}
            {settings.websiteUrl && (
              <>
                <span className="text-slate-300">·</span>
                <a
                  href={settings.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-700 hover:underline"
                >
                  {settings.websiteUrl.replace(/^https?:\/\//, '')}
                </a>
              </>
            )}
          </div>

          <div className="flex items-center gap-4">
            <a
              href="#licensing-guide"
              className="font-medium text-slate-600 transition-colors hover:text-slate-900"
            >
              Plan Terms Guide
            </a>
            <a
              href={settings.contactPageUrl || 'https://gnbmentor.com/contact/'}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-blue-700 transition-colors hover:text-blue-900"
            >
              Contact Us
            </a>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="font-medium text-slate-500 transition-colors hover:text-slate-900"
            >
              Reseller Workspace
            </button>
          </div>
        </div>
      </footer>

      {/* Product Detail Modal */}
      {detailTarget && (
        <ProductDetailModal
          product={detailTarget.product}
          initialVariant={detailTarget.variant}
          pricingSettings={{
            pricingBasis: settings.pricingBasis,
            markupPercent: settings.markupPercent,
          }}
          resellerMode={resellerMode}
          quoteItems={quoteItems}
          onClose={() => setDetailTarget(null)}
          onSetQuantity={handleSetQuoteQuantity}
          onCopyProductLink={handleCopyProductLink}
        />
      )}

      {/* Customer Quote / Request Drawer */}
      <QuoteDrawer
        open={quoteDrawerOpen}
        items={quoteItems}
        settings={settings}
        resellerMode={resellerMode}
        onClose={() => setQuoteDrawerOpen(false)}
        onUpdateQty={handleUpdateQtyBySku}
        onRemoveItem={handleRemoveBySku}
        onClearAll={() => setQuoteItems([])}
      />

      {/* Reseller Workspace Modal */}
      <ResellerSettingsModal
        open={settingsOpen}
        settings={settings}
        resellerMode={resellerMode}
        customCsvMeta={customCsvMeta}
        totalCatalogRows={catalog.summary.totalRawRows}
        totalGroupedPlans={catalog.summary.totalGroupedProducts}
        onClose={() => setSettingsOpen(false)}
        onSaveSettings={(next) => {
          setSettings(next);
          saveResellerSettings(next);
        }}
        onToggleResellerMode={setResellerMode}
        onUploadCsv={(text, fileName) => {
          saveCustomCsv(text, fileName);
          setCsvText(text);
          setCustomCsvMeta({
            fileName,
            updatedAt: new Date().toISOString(),
          });
          showToast(`Loaded updated price list: ${fileName}`);
        }}
        onResetCsv={() => {
          clearCustomCsv();
          void loadBundledCsv();
          showToast('Reverted to default price list');
        }}
        onCopyCleanCustomerLink={handleCopyCleanStorefrontLink}
      />

      {/* Subtle Non-Blocking Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          <Check className="h-3.5 w-3.5 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

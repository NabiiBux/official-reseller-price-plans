import { ArrowUpRight, Check, Link2, Minus, Plus, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  GroupedProduct,
  ProductVariant,
  QuoteItem,
  ResellerSettings,
} from '../types/catalog';
import { getCategoryTheme } from '../utils/categoryTheme';
import { formatMoney } from '../utils/csvParser';
import { explainPlanTerms } from '../utils/licensingExplainer';
import { getCustomerUnitPrice } from '../utils/pricing';

interface PopularSpotlightProps {
  products: GroupedProduct[];
  pricingSettings: Pick<ResellerSettings, 'pricingBasis' | 'markupPercent'>;
  resellerMode: boolean;
  quoteItems: QuoteItem[];
  onAddOrUpdate: (product: GroupedProduct, variant: ProductVariant, delta: number) => void;
  onOpenDetail: (product: GroupedProduct, variant: ProductVariant) => void;
  onCopyProductLink: (variant: ProductVariant) => void;
}

const FEATURED_PATTERNS = [
  { match: /^google workspace business starter$/i },
  { match: /^m365 business basic \(nce\)|^microsoft 365 business basic \(nce\)$/i },
  { match: /^google workspace business standard$/i },
  { match: /^m365 business standard \(nce\)|^microsoft 365 business standard \(nce\)$/i },
  { match: /^google workspace business plus$/i },
  { match: /^microsoft 365 business premium \(nce\)$/i },
];

function VendorMark({ isGoogle }: { isGoogle: boolean }) {
  if (isGoogle) {
    return (
      <span
        aria-hidden="true"
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-emerald-200 bg-emerald-50 font-display text-xs font-extrabold text-emerald-700"
      >
        G
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className="inline-grid h-7 w-7 shrink-0 grid-cols-2 gap-0.5 rounded-md border border-blue-200 bg-blue-50 p-1.5"
    >
      <span className="rounded-[1px] bg-red-500" />
      <span className="rounded-[1px] bg-emerald-500" />
      <span className="rounded-[1px] bg-blue-500" />
      <span className="rounded-[1px] bg-amber-400" />
    </span>
  );
}

export function PopularSpotlight({
  products,
  pricingSettings,
  resellerMode,
  quoteItems,
  onAddOrUpdate,
  onOpenDetail,
  onCopyProductLink,
}: PopularSpotlightProps) {
  const [variantSelections, setVariantSelections] = useState<Record<string, string>>({});
  const [copiedSku, setCopiedSku] = useState<string>('');

  const featuredProducts = useMemo(() => {
    const commercial = products.filter(
      (p) => p.segment === 'Commercial' && !p.isZeroPricedOnly
    );
    const chosen: GroupedProduct[] = [];
    const usedIds = new Set<string>();

    for (const rule of FEATURED_PATTERNS) {
      const found = commercial.find(
        (p) => !usedIds.has(p.id) && rule.match.test(p.baseName)
      );
      if (found) {
        chosen.push(found);
        usedIds.add(found.id);
      }
    }

    if (chosen.length < 6) {
      for (const p of commercial) {
        if (chosen.length >= 6) break;
        if (!usedIds.has(p.id) && p.isTopFeatured) {
          chosen.push(p);
          usedIds.add(p.id);
        }
      }
    }

    return chosen;
  }, [products]);

  if (featuredProducts.length === 0) return null;

  return (
    <section aria-labelledby="popular-spotlight-heading" className="mb-10">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-700">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            <span>Most Requested Plans</span>
          </p>
          <h2
            id="popular-spotlight-heading"
            className="mt-0.5 font-display text-xl font-bold tracking-tight text-slate-900 sm:text-2xl"
          >
            Popular Google Workspace &amp; Microsoft 365 Plans
          </h2>
        </div>
        <p className="text-xs text-slate-500">
          Choose a billing term and add seats to your plan request
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {featuredProducts.map((product) => {
          const isGoogle = product.category === 'Google Workspace';
          const theme = getCategoryTheme(product.category);
          const selectedId =
            variantSelections[product.id] ?? product.defaultVariantId;
          const variant =
            product.variants.find((v) => v.id === selectedId) ?? product.variants[0];

          const customerPrice = getCustomerUnitPrice(
            variant.srp,
            variant.yourCost,
            pricingSettings
          );
          const planInfo = explainPlanTerms(product, variant);
          const marginAmt = customerPrice - variant.yourCost;
          const existing = quoteItems.find((q) => q.sku === variant.sku);
          const qty = existing?.quantity ?? 0;

          return (
            <article
              key={product.id}
              className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
            >
              <div>
                <div className={`h-1 w-full ${theme.accentBar}`} />

                <div className="p-5">
                  {/* Top Vendor Mark + Metadata + Share */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <VendorMark isGoogle={isGoogle} />
                      <p className="truncate text-xs font-semibold text-slate-500">
                        <span className={theme.labelText}>{product.category}</span>
                        <span className="mx-1.5 text-slate-300">·</span>
                        <span>Popular</span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onCopyProductLink(variant);
                        setCopiedSku(variant.sku);
                        setTimeout(() => setCopiedSku(''), 1600);
                      }}
                      className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-slate-400 transition-colors hover:text-slate-700"
                    >
                      {copiedSku === variant.sku ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          <span className="text-emerald-700">Copied</span>
                        </>
                      ) : (
                        <>
                          <Link2 className="h-3.5 w-3.5" />
                          <span>Share</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Product Title */}
                  <button
                    type="button"
                    onClick={() => onOpenDetail(product, variant)}
                    className="group mt-3 block w-full text-left"
                  >
                    <h3
                      className={`font-display text-base font-bold leading-snug text-slate-900 transition-colors ${theme.hoverTitle}`}
                    >
                      {product.baseName}
                    </h3>
                  </button>

                  <p className="mt-1 text-xs font-medium text-slate-500">
                    {planInfo.badgesSummary}
                  </p>

                  {/* Billing Term Switcher */}
                  {product.variants.length > 1 && (
                    <div className="mt-3.5 flex flex-wrap gap-1.5">
                      {product.variants.map((v) => {
                        const active = v.id === variant.id;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() =>
                              setVariantSelections((prev) => ({
                                ...prev,
                                [product.id]: v.id,
                              }))
                            }
                            className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${
                              active
                                ? theme.activeBtn
                                : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-white'
                            }`}
                          >
                            {v.shortBillingLabel}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Billing Summary & SKU */}
                  <div className="mt-3 text-xs text-slate-500">
                    <p className="text-slate-600">{variant.billingLabel}</p>
                    <p className="mt-0.5 font-mono">SKU: {variant.sku}</p>
                  </div>

                  {resellerMode && (
                    <div className="mt-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-[11px] tabular-nums">
                      <div className="flex justify-between text-slate-600">
                        <span>Your Cost:</span>
                        <span className="font-semibold text-slate-900">
                          {formatMoney(variant.yourCost, variant.currency)}
                        </span>
                      </div>
                      <div className="flex justify-between text-emerald-700">
                        <span>Margin (+{pricingSettings.markupPercent}%):</span>
                        <span className="font-semibold">
                          +{formatMoney(marginAmt, variant.currency)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-end justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-5 py-3.5">
                <div>
                  <div className="flex items-baseline gap-1">
                    <span className="font-mono text-xl font-bold text-slate-900 tabular-nums">
                      {formatMoney(customerPrice, variant.currency)}
                    </span>
                    {variant.priceSuffix && (
                      <span className="text-xs font-medium text-slate-500">
                        {variant.priceSuffix}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenDetail(product, variant)}
                    className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
                  >
                    <span>View details</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </button>
                </div>

                {qty > 0 ? (
                  <div
                    className={`flex items-center rounded-md border ${theme.stepperBox}`}
                  >
                    <button
                      type="button"
                      onClick={() => onAddOrUpdate(product, variant, -1)}
                      aria-label="Decrease quantity"
                      className={`px-2.5 py-1.5 ${theme.stepperHover}`}
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-[2rem] text-center font-mono text-sm font-bold tabular-nums">
                      {qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => onAddOrUpdate(product, variant, 1)}
                      aria-label="Increase quantity"
                      className={`px-2.5 py-1.5 ${theme.stepperHover}`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => onAddOrUpdate(product, variant, 1)}
                    className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors ${theme.primaryBtn}`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Select Plan</span>
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

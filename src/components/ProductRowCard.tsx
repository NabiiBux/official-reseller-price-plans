import { ArrowUpRight, Check, Copy, Link2, Minus, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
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

interface ProductRowCardProps {
  product: GroupedProduct;
  preferredVariantId?: string;
  pricingSettings: Pick<ResellerSettings, 'pricingBasis' | 'markupPercent'>;
  resellerMode: boolean;
  quoteItems: QuoteItem[];
  onAddOrUpdate: (product: GroupedProduct, variant: ProductVariant, delta: number) => void;
  onOpenDetail: (product: GroupedProduct, variant: ProductVariant) => void;
  onCopyProductLink: (variant: ProductVariant) => void;
}

export function ProductRowCard({
  product,
  preferredVariantId,
  pricingSettings,
  resellerMode,
  quoteItems,
  onAddOrUpdate,
  onOpenDetail,
  onCopyProductLink,
}: ProductRowCardProps) {
  const initialId =
    preferredVariantId && product.variants.some((v) => v.id === preferredVariantId)
      ? preferredVariantId
      : product.defaultVariantId;

  const [selectedVariantId, setSelectedVariantId] = useState<string>(initialId);

  useEffect(() => {
    if (
      preferredVariantId &&
      product.variants.some((v) => v.id === preferredVariantId)
    ) {
      setSelectedVariantId(preferredVariantId);
    }
  }, [preferredVariantId, product.variants]);

  const [copiedSku, setCopiedSku] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const theme = getCategoryTheme(product.category);
  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];
  const planInfo = explainPlanTerms(product, selectedVariant);

  const existingQuoteItem = quoteItems.find((item) => item.sku === selectedVariant.sku);
  const qty = existingQuoteItem?.quantity ?? 0;

  const customerPrice = getCustomerUnitPrice(
    selectedVariant.srp,
    selectedVariant.yourCost,
    pricingSettings
  );
  const unitMargin = customerPrice - selectedVariant.yourCost;
  const marginPct =
    selectedVariant.yourCost > 0
      ? Math.round((unitMargin / selectedVariant.yourCost) * 1000) / 10
      : customerPrice > 0
      ? Math.round((unitMargin / customerPrice) * 1000) / 10
      : 0;

  const handleCopySku = () => {
    navigator.clipboard?.writeText(selectedVariant.sku);
    setCopiedSku(true);
    setTimeout(() => setCopiedSku(false), 1600);
  };

  const handleCopyLink = () => {
    onCopyProductLink(selectedVariant);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1600);
  };

  return (
    <article className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md">
      <div>
        {/* Crisp Semantic Category Accent Line */}
        <div className={`h-1 w-full ${theme.accentBar}`} />

        <div className="p-5 pb-3">
          {/* Top Metadata Line (Zero-pill discipline with middot separator) */}
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <p className="truncate font-semibold tracking-wide">
              <span className={theme.labelText}>{product.offerFamily}</span>
              {product.segment !== 'Commercial' && (
                <>
                  <span className="mx-1.5 text-slate-300">·</span>
                  <span className="text-amber-700">{product.segment}</span>
                </>
              )}
              {product.isTopFeatured && (
                <>
                  <span className="mx-1.5 text-slate-300">·</span>
                  <span className="text-slate-700">Popular</span>
                </>
              )}
            </p>

            <button
              type="button"
              onClick={handleCopyLink}
              title="Copy direct customer link to this plan"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-slate-400 transition-colors hover:text-slate-800"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Link Copied</span>
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" />
                  <span>Share</span>
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => onOpenDetail(product, selectedVariant)}
            className="group block w-full text-left"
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

          {product.variants.length > 1 && (
            <div className="mt-3">
              <div
                role="group"
                aria-label="Billing options"
                className="flex flex-wrap gap-1.5"
              >
                {product.variants.map((variant) => {
                  const isSelected = variant.id === selectedVariant.id;
                  const inQuote = quoteItems.some((q) => q.sku === variant.sku);
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariantId(variant.id)}
                      className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${
                        isSelected
                          ? theme.activeBtn
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-white'
                      }`}
                    >
                      {variant.shortBillingLabel}
                      {inQuote ? ' ✓' : ''}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-3 space-y-1 text-xs text-slate-600">
            <p>{selectedVariant.billingLabel}</p>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-slate-500">
                SKU: {selectedVariant.sku}
              </span>
              <button
                type="button"
                onClick={handleCopySku}
                className="inline-flex items-center gap-1 text-slate-400 hover:text-slate-700"
                title="Copy exact distributor SKU"
              >
                {copiedSku ? (
                  <Check className="h-3 w-3 text-emerald-600" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
              </button>
              {selectedVariant.usageMeters.length > 0 && (
                <span className="text-slate-500">
                  · +{selectedVariant.usageMeters.length} usage meter
                  {selectedVariant.usageMeters.length > 1 ? 's' : ''}
                </span>
              )}
            </div>
          </div>

          {resellerMode && (
            <div className="mt-3 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs tabular-nums">
              <div className="flex items-center justify-between text-slate-600">
                <span>Distributor Cost:</span>
                <span className="font-medium text-slate-900">
                  {formatMoney(selectedVariant.yourCost, selectedVariant.currency)}
                </span>
              </div>
              <div className="mt-0.5 flex items-center justify-between">
                <span className="text-slate-600">
                  Markup ({pricingSettings.markupPercent}% on{' '}
                  {pricingSettings.pricingBasis === 'cost' ? 'Cost' : 'SRP'}):
                </span>
                <span
                  className={`font-semibold ${
                    unitMargin > 0
                      ? 'text-emerald-700'
                      : unitMargin < 0
                      ? 'text-rose-700'
                      : 'text-slate-600'
                  }`}
                >
                  {unitMargin >= 0 ? '+' : ''}
                  {formatMoney(unitMargin, selectedVariant.currency)} ({marginPct}%)
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Price & Select Action Footer */}
      <div className="mt-2 flex items-end justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-5 pb-4 pt-3.5">
        <div>
          {customerPrice > 0 ? (
            <div className="flex items-baseline gap-1">
              <span className="font-mono text-xl font-bold tracking-tight text-slate-900 tabular-nums">
                {formatMoney(customerPrice, selectedVariant.currency)}
              </span>
              {selectedVariant.priceSuffix && (
                <span className="text-xs font-medium text-slate-500">
                  {selectedVariant.priceSuffix}
                </span>
              )}
            </div>
          ) : (
            <span className="font-display text-sm font-semibold text-slate-700">
              Usage / Activation Plan
            </span>
          )}
          <button
            type="button"
            onClick={() => onOpenDetail(product, selectedVariant)}
            className="mt-0.5 inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            <span>
              Compare{' '}
              {product.variants.length > 1
                ? `${product.variants.length} options`
                : 'details'}
            </span>
            <ArrowUpRight className="h-3 w-3" />
          </button>
        </div>

        {qty > 0 ? (
          <div className={`flex items-center rounded-md border ${theme.stepperBox}`}>
            <button
              type="button"
              onClick={() => onAddOrUpdate(product, selectedVariant, -1)}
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
              onClick={() => onAddOrUpdate(product, selectedVariant, 1)}
              aria-label="Increase quantity"
              className={`px-2.5 py-1.5 ${theme.stepperHover}`}
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => onAddOrUpdate(product, selectedVariant, 1)}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors ${theme.primaryBtn}`}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Select Plan</span>
          </button>
        )}
      </div>
    </article>
  );
}

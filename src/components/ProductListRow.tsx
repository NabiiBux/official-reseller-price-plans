import { ArrowUpRight, Check, Link2, Minus, Plus } from 'lucide-react';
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

interface ProductListRowProps {
  product: GroupedProduct;
  preferredVariantId?: string;
  pricingSettings: Pick<ResellerSettings, 'pricingBasis' | 'markupPercent'>;
  resellerMode: boolean;
  quoteItems: QuoteItem[];
  onAddOrUpdate: (product: GroupedProduct, variant: ProductVariant, delta: number) => void;
  onOpenDetail: (product: GroupedProduct, variant: ProductVariant) => void;
  onCopyProductLink: (variant: ProductVariant) => void;
}

export function ProductListRow({
  product,
  preferredVariantId,
  pricingSettings,
  resellerMode,
  quoteItems,
  onAddOrUpdate,
  onOpenDetail,
  onCopyProductLink,
}: ProductListRowProps) {
  const initialId =
    preferredVariantId && product.variants.some((v) => v.id === preferredVariantId)
      ? preferredVariantId
      : product.defaultVariantId;

  const [selectedVariantId, setSelectedVariantId] = useState<string>(initialId);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (
      preferredVariantId &&
      product.variants.some((v) => v.id === preferredVariantId)
    ) {
      setSelectedVariantId(preferredVariantId);
    }
  }, [preferredVariantId, product.variants]);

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

  return (
    <div className="flex flex-col gap-3 border-b border-slate-200 bg-white px-5 py-4 transition-colors last:border-b-0 hover:bg-slate-50/70 lg:flex-row lg:items-center lg:justify-between lg:gap-5">
      {/* Left: Product Name, Category, Unit Summary, SKU */}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span
            aria-hidden="true"
            className={`h-2 w-2 shrink-0 rounded-full ${theme.accentBar}`}
          />
          <span className={`font-semibold ${theme.labelText}`}>
            {product.offerFamily}
          </span>
          {product.segment !== 'Commercial' && (
            <>
              <span className="text-slate-300">·</span>
              <span className="text-amber-700">{product.segment}</span>
            </>
          )}
          <span className="text-slate-300">·</span>
          <span className="font-mono text-slate-500">{selectedVariant.sku}</span>
        </div>

        <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <button
            type="button"
            onClick={() => onOpenDetail(product, selectedVariant)}
            className={`text-left font-display text-sm font-bold text-slate-900 transition-colors sm:text-[15px] ${theme.hoverTitle}`}
          >
            {product.baseName}
          </button>
          <span className="text-xs text-slate-500">{planInfo.badgesSummary}</span>
        </div>
      </div>

      {/* Middle: Billing Term Switcher */}
      <div className="flex flex-wrap items-center gap-1.5 lg:w-64 lg:justify-end">
        {product.variants.map((variant) => {
          const isSelected = variant.id === selectedVariant.id;
          return (
            <button
              key={variant.id}
              type="button"
              onClick={() => setSelectedVariantId(variant.id)}
              className={`rounded-md border px-2 py-1 text-xs font-semibold transition-colors ${
                isSelected
                  ? theme.activeBtn
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-white'
              }`}
            >
              {variant.shortBillingLabel}
            </button>
          );
        })}
      </div>

      {/* Right: Price, Share, & Select */}
      <div className="flex items-center justify-between gap-4 lg:w-80 lg:justify-end">
        <div className="text-left lg:text-right">
          {customerPrice > 0 ? (
            <div className="font-mono text-base font-bold text-slate-900 tabular-nums">
              {formatMoney(customerPrice, selectedVariant.currency)}
              {selectedVariant.priceSuffix && (
                <span className="ml-0.5 text-xs font-normal text-slate-500">
                  {selectedVariant.priceSuffix}
                </span>
              )}
            </div>
          ) : (
            <span className="text-xs font-semibold text-slate-600">
              Usage / Activation
            </span>
          )}
          {resellerMode && (
            <div className="font-mono text-[11px] text-emerald-700 tabular-nums">
              Cost: {formatMoney(selectedVariant.yourCost, selectedVariant.currency)}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onCopyProductLink(selectedVariant);
              setCopiedLink(true);
              setTimeout(() => setCopiedLink(false), 1600);
            }}
            title="Copy direct link"
            aria-label={`Share ${product.baseName}`}
            className="rounded-md border border-slate-200 p-2 text-slate-500 transition-colors hover:border-slate-300 hover:bg-white hover:text-slate-900"
          >
            {copiedLink ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Link2 className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onOpenDetail(product, selectedVariant)}
            title="Compare all billing options"
            aria-label={`Details for ${product.baseName}`}
            className="rounded-md border border-slate-200 p-2 text-slate-500 transition-colors hover:border-slate-300 hover:bg-white hover:text-slate-900"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>

          {qty > 0 ? (
            <div className={`flex items-center rounded-md border ${theme.stepperBox}`}>
              <button
                type="button"
                onClick={() => onAddOrUpdate(product, selectedVariant, -1)}
                aria-label="Decrease quantity"
                className={`px-2 py-1.5 ${theme.stepperHover}`}
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[1.75rem] text-center font-mono text-xs font-bold tabular-nums">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => onAddOrUpdate(product, selectedVariant, 1)}
                aria-label="Increase quantity"
                className={`px-2 py-1.5 ${theme.stepperHover}`}
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onAddOrUpdate(product, selectedVariant, 1)}
              className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md border px-3 py-1.5 text-xs font-semibold transition-colors ${theme.primaryBtn}`}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Select</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

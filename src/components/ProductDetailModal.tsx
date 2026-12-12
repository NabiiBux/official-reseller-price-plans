import { Check, Copy, Link2, Minus, Plus, X } from 'lucide-react';
import { useState } from 'react';
import {
  GroupedProduct,
  ProductVariant,
  QuoteItem,
  ResellerSettings,
} from '../types/catalog';
import { formatMoney } from '../utils/csvParser';
import { explainPlanTerms } from '../utils/licensingExplainer';
import { getCustomerUnitPrice } from '../utils/pricing';

interface ProductDetailModalProps {
  product: GroupedProduct;
  initialVariant: ProductVariant;
  pricingSettings: Pick<ResellerSettings, 'pricingBasis' | 'markupPercent'>;
  resellerMode: boolean;
  quoteItems: QuoteItem[];
  onClose: () => void;
  onSetQuantity: (product: GroupedProduct, variant: ProductVariant, quantity: number) => void;
  onCopyProductLink: (variant: ProductVariant) => void;
}

export function ProductDetailModal({
  product,
  initialVariant,
  pricingSettings,
  resellerMode,
  quoteItems,
  onClose,
  onSetQuantity,
  onCopyProductLink,
}: ProductDetailModalProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>(initialVariant.id);
  const selectedVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];

  const existingItem = quoteItems.find((q) => q.sku === selectedVariant.sku);
  const [seatInput, setSeatInput] = useState<number>(existingItem?.quantity ?? 1);
  const [copiedSku, setCopiedSku] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const unitPrice = getCustomerUnitPrice(
    selectedVariant.srp,
    selectedVariant.yourCost,
    pricingSettings
  );
  const planInfo = explainPlanTerms(product, selectedVariant);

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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-detail-title"
    >
      <div className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
        {/* Top Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {product.category}
              <span className="mx-1.5 text-slate-300">·</span>
              {product.offerFamily}
              <span className="mx-1.5 text-slate-300">·</span>
              {product.segment}
            </p>
            <h2
              id="product-detail-title"
              className="mt-1 font-display text-xl font-bold text-slate-900"
            >
              {product.baseName}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close plan details"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* All Billing Options Table */}
          <div>
            <h3 className="mb-3 font-display text-xs font-bold uppercase tracking-wider text-slate-500">
              Select Billing &amp; Commitment Option ({product.variants.length})
            </h3>
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5">Plan Option</th>
                    <th className="px-4 py-2.5">SKU</th>
                    <th className="px-4 py-2.5 text-right">Customer Price</th>
                    {resellerMode && (
                      <th className="px-4 py-2.5 text-right">Cost / Margin</th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {product.variants.map((variant) => {
                    const isSelected = variant.id === selectedVariant.id;
                    const vPrice = getCustomerUnitPrice(
                      variant.srp,
                      variant.yourCost,
                      pricingSettings
                    );
                    const vMargin = vPrice - variant.yourCost;
                    const monthlyEquiv =
                      variant.billingCycle.toLowerCase() === 'yearly' && vPrice > 0
                        ? vPrice / 12
                        : variant.billingCycle.toLowerCase() === 'triennial' && vPrice > 0
                        ? vPrice / 36
                        : null;

                    return (
                      <tr
                        key={variant.id}
                        onClick={() => {
                          setSelectedVariantId(variant.id);
                          const q = quoteItems.find((item) => item.sku === variant.sku);
                          setSeatInput(q?.quantity ?? 1);
                        }}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-sky-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            <input
                              type="radio"
                              name="variant-choice"
                              checked={isSelected}
                              onChange={() => setSelectedVariantId(variant.id)}
                              className="h-4 w-4 text-sky-700 focus:ring-sky-600"
                            />
                            <div>
                              <p className="font-medium text-slate-900">
                                {variant.billingLabel}
                              </p>
                              <p className="text-xs text-slate-500">
                                Term: {variant.commitmentTerm} · Billed: {variant.billingCycle}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-600">
                          {variant.sku}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          <span className="font-mono font-semibold text-slate-900">
                            {vPrice > 0
                              ? `${formatMoney(vPrice, variant.currency)}${variant.priceSuffix}`
                              : 'Usage / Activation'}
                          </span>
                          {monthlyEquiv !== null && (
                            <p className="font-mono text-xs text-slate-500">
                              ~{formatMoney(monthlyEquiv, variant.currency)}/mo equiv.
                            </p>
                          )}
                        </td>
                        {resellerMode && (
                          <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                            <span className="text-slate-700">
                              {formatMoney(variant.yourCost, variant.currency)}
                            </span>
                            <p
                              className={
                                vMargin >= 0 ? 'text-emerald-700' : 'text-rose-700'
                              }
                            >
                              {vMargin >= 0 ? '+' : ''}
                              {formatMoney(vMargin, variant.currency)}
                            </p>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Selected Plan Exact SKU & Direct Link */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-700">Selected SKU:</span>
              <code className="font-mono font-semibold text-slate-900">
                {selectedVariant.sku}
              </code>
              <button
                type="button"
                onClick={handleCopySku}
                className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-0.5 text-slate-600 hover:text-slate-900"
              >
                {copiedSku ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600" />
                    <span className="text-emerald-700">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy SKU</span>
                  </>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 hover:border-slate-400 hover:text-sky-800"
            >
              {copiedLink ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Direct Plan Link Copied</span>
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" />
                  <span>Copy Direct Link to This Plan</span>
                </>
              )}
            </button>
          </div>

          {/* Plain-English Terms Breakdown */}
          {planInfo.notes.length > 0 && (
            <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-4">
              <h3 className="mb-2 font-display text-xs font-bold uppercase tracking-wider text-blue-900">
                What These Plan Terms Mean ({planInfo.unitLabel})
              </h3>
              <dl className="space-y-2 text-xs">
                {planInfo.notes.map((n) => (
                  <div key={n.term}>
                    <dt className="font-semibold text-slate-900">{n.term}</dt>
                    <dd className="text-slate-600">{n.meaning}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          {/* Child Usage Meters if bundled */}
          {selectedVariant.usageMeters.length > 0 && (
            <div>
              <h3 className="mb-2 font-display text-xs font-bold uppercase tracking-wider text-slate-500">
                Associated Usage Meters
              </h3>
              <div className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
                {selectedVariant.usageMeters.map((meter) => (
                  <div
                    key={meter.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-medium text-slate-800">{meter.offerName}</p>
                      <p className="font-mono text-slate-500">SKU: {meter.sku}</p>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <span className="font-semibold text-slate-900">
                        {formatMoney(
                          getCustomerUnitPrice(meter.srp, meter.yourCost, pricingSettings),
                          meter.currency
                        )}
                      </span>
                      <span className="ml-1 text-slate-500">/ {meter.billingCycle}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Purchase / Selection Footer */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-3">
            <label htmlFor="detail-seats" className="text-xs font-semibold text-slate-700">
              Seats / Qty:
            </label>
            <div className="flex items-center rounded-md border border-slate-300 bg-white">
              <button
                type="button"
                onClick={() => setSeatInput((q) => Math.max(1, q - 1))}
                aria-label="Decrease seats"
                className="px-2.5 py-1.5 text-slate-600 hover:bg-slate-100"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <input
                id="detail-seats"
                type="number"
                min={1}
                value={seatInput}
                onChange={(e) =>
                  setSeatInput(Math.max(1, Number.parseInt(e.target.value, 10) || 1))
                }
                className="w-14 border-x border-slate-200 py-1 text-center font-mono text-sm font-semibold text-slate-900 tabular-nums focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSeatInput((q) => q + 1)}
                aria-label="Increase seats"
                className="px-2.5 py-1.5 text-slate-600 hover:bg-slate-100"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            {unitPrice > 0 && (
              <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                = {formatMoney(unitPrice * seatInput, selectedVariant.currency)}
                {selectedVariant.priceSuffix}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              onSetQuantity(product, selectedVariant, seatInput);
              onClose();
            }}
            className="inline-flex items-center gap-2 rounded-md bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-800"
          >
            <span>{existingItem ? 'Update Plan Request' : 'Add to Plan Request'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

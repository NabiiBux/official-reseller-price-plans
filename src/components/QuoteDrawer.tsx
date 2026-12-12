import {
  Check,
  Copy,
  Link2,
  Mail,
  MessageSquare,
  Minus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { QuoteItem, ResellerSettings } from '../types/catalog';
import { formatMoney } from '../utils/csvParser';
import {
  buildMailtoHref,
  buildWhatsAppHref,
  calculateQuoteTotals,
  formatQuotePlainText,
  getCustomerUnitPrice,
} from '../utils/pricing';
import { buildShareUrl } from '../utils/urlSync';

interface QuoteDrawerProps {
  open: boolean;
  items: QuoteItem[];
  settings: ResellerSettings;
  resellerMode: boolean;
  onClose: () => void;
  onUpdateQty: (sku: string, quantity: number) => void;
  onRemoveItem: (sku: string) => void;
  onClearAll: () => void;
}

export function QuoteDrawer({
  open,
  items,
  settings,
  resellerMode,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearAll,
}: QuoteDrawerProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerCompany, setCustomerCompany] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerNotes, setCustomerNotes] = useState('');
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedDistributorList, setCopiedDistributorList] = useState(false);

  if (!open) return null;

  const totals = calculateQuoteTotals(items, settings);
  const quoteShareUrl = buildShareUrl({ quoteItems: items });

  const customerSummaryText = formatQuotePlainText({
    items,
    settings,
    customerName,
    customerCompany,
    customerEmail,
    customerNotes,
    quoteUrl: quoteShareUrl,
    includeResellerCosts: false,
  });

  const handleCopySummary = () => {
    navigator.clipboard?.writeText(customerSummaryText);
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2000);
  };

  const handleCopyQuoteLink = () => {
    navigator.clipboard?.writeText(quoteShareUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyDistributorOrder = () => {
    const lines = items.map(
      (item) =>
        `${item.sku}\t${item.quantity}\t${item.offerName}\tCost:${formatMoney(item.yourCost * item.quantity, item.currency)}\tCustomer:${formatMoney(getCustomerUnitPrice(item.srp, item.yourCost, settings) * item.quantity, item.currency)}`
    );
    navigator.clipboard?.writeText(lines.join('\n'));
    setCopiedDistributorList(true);
    setTimeout(() => setCopiedDistributorList(false), 2000);
  };

  const whatsappHref = buildWhatsAppHref(settings.whatsappNumber, customerSummaryText);
  const mailtoHref = buildMailtoHref(
    settings.email,
    `License Plan Request${customerCompany ? ` — ${customerCompany}` : ''}`,
    customerSummaryText
  );

  const totalCostRecurringMonthly = totals.monthlyRecurringCost;
  const totalProfitMonthly = totals.monthlyRecurringCustomer - totalCostRecurringMonthly;
  const totalProfitYearly = totals.yearlyRecurringCustomer - totals.yearlyRecurringCost;
  const totalProfitOneTime = totals.oneTimeCustomer - totals.oneTimeCost;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quote-drawer-title"
    >
      <div className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2
              id="quote-drawer-title"
              className="font-display text-lg font-bold text-slate-900"
            >
              Selected Plans ({items.length})
            </h2>
            <p className="text-xs text-slate-500">
              Review licenses and send your selection to {settings.companyName}.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close plan request drawer"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {items.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center">
              <p className="font-display text-sm font-semibold text-slate-800">
                No plans selected yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Browse the catalog and click &ldquo;Select Plan&rdquo; on any Microsoft 365,
                Dynamics, Azure, or security license to build your request.
              </p>
            </div>
          ) : (
            <>
              {/* Itemized List */}
              <div className="divide-y divide-slate-200 rounded-lg border border-slate-200">
                {items.map((item) => {
                  const unitPrice = getCustomerUnitPrice(
                    item.srp,
                    item.yourCost,
                    settings
                  );
                  const lineTotal = unitPrice * item.quantity;
                  const lineCost = item.yourCost * item.quantity;

                  return (
                    <div key={item.sku} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-display text-sm font-semibold text-slate-900">
                            {item.offerName}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {item.billingLabel} ·{' '}
                            <span className="font-mono">{item.sku}</span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.sku)}
                          aria-label={`Remove ${item.offerName}`}
                          className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-3">
                        <div className="flex items-center rounded-md border border-slate-300 bg-white">
                          <button
                            type="button"
                            onClick={() =>
                              item.quantity <= 1
                                ? onRemoveItem(item.sku)
                                : onUpdateQty(item.sku, item.quantity - 1)
                            }
                            aria-label="Decrease quantity"
                            className="px-2 py-1 text-slate-600 hover:bg-slate-100"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <input
                            type="number"
                            min={1}
                            value={item.quantity}
                            onChange={(e) =>
                              onUpdateQty(
                                item.sku,
                                Math.max(1, Number.parseInt(e.target.value, 10) || 1)
                              )
                            }
                            className="w-12 border-x border-slate-200 py-1 text-center font-mono text-xs font-semibold text-slate-900 tabular-nums focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.sku, item.quantity + 1)}
                            aria-label="Increase quantity"
                            className="px-2 py-1 text-slate-600 hover:bg-slate-100"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="text-right font-mono tabular-nums">
                          <p className="text-sm font-semibold text-slate-900">
                            {formatMoney(lineTotal, item.currency)}
                            <span className="text-xs font-normal text-slate-500">
                              {item.priceSuffix}
                            </span>
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {formatMoney(unitPrice, item.currency)} × {item.quantity}
                          </p>
                        </div>
                      </div>

                      {resellerMode && (
                        <div className="mt-2.5 flex items-center justify-between rounded bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] tabular-nums text-slate-600">
                          <span>
                            Cost: {formatMoney(lineCost, item.currency)}
                          </span>
                          <span
                            className={
                              lineTotal - lineCost >= 0
                                ? 'font-semibold text-emerald-700'
                                : 'font-semibold text-rose-700'
                            }
                          >
                            Margin: {lineTotal - lineCost >= 0 ? '+' : ''}
                            {formatMoney(lineTotal - lineCost, item.currency)}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Totals Summary */}
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <span>Estimated Plan Totals</span>
                  <button
                    type="button"
                    onClick={onClearAll}
                    className="font-medium normal-case text-rose-600 hover:underline"
                  >
                    Clear All
                  </button>
                </div>

                {totals.monthlyRecurringCustomer > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Monthly Recurring</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      {formatMoney(totals.monthlyRecurringCustomer)}/mo
                    </span>
                  </div>
                )}
                {totals.yearlyRecurringCustomer > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Annual Billing</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      {formatMoney(totals.yearlyRecurringCustomer)}/yr
                    </span>
                  </div>
                )}
                {totals.triennialRecurringCustomer > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">3-Year Billing</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      {formatMoney(totals.triennialRecurringCustomer)}/3 yrs
                    </span>
                  </div>
                )}
                {totals.oneTimeCustomer > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">One-Time Setup / License</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      {formatMoney(totals.oneTimeCustomer)}
                    </span>
                  </div>
                )}

                {resellerMode && (
                  <div className="mt-2 border-t border-slate-200 pt-2 font-mono text-xs tabular-nums space-y-1">
                    {totals.monthlyRecurringCost > 0 && (
                      <div className="flex justify-between text-slate-600">
                        <span>Distributor Monthly Cost:</span>
                        <span>
                          {formatMoney(totalCostRecurringMonthly)} (Profit:{' '}
                          <strong className="text-emerald-700">
                            {formatMoney(totalProfitMonthly)}
                          </strong>
                          )
                        </span>
                      </div>
                    )}
                    {totals.yearlyRecurringCost > 0 && (
                      <div className="flex justify-between text-slate-600">
                        <span>Distributor Annual Cost:</span>
                        <span>
                          {formatMoney(totals.yearlyRecurringCost)} (Profit:{' '}
                          <strong className="text-emerald-700">
                            {formatMoney(totalProfitYearly)}
                          </strong>
                          )
                        </span>
                      </div>
                    )}
                    {totals.oneTimeCost > 0 && (
                      <div className="flex justify-between text-slate-600">
                        <span>Distributor One-Time Cost:</span>
                        <span>
                          {formatMoney(totals.oneTimeCost)} (Profit:{' '}
                          <strong className="text-emerald-700">
                            {formatMoney(totalProfitOneTime)}
                          </strong>
                          )
                        </span>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={handleCopyDistributorOrder}
                      className="mt-1 inline-flex items-center gap-1.5 text-sky-700 hover:underline"
                    >
                      {copiedDistributorList ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Distributor SKUs Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy SKU List for Distributor Order</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              {/* Customer Contact Info for Request */}
              <div className="space-y-3">
                <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500">
                  Your Details (Optional)
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Your Name"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Company / Organization"
                    value={customerCompany}
                    onChange={(e) => setCustomerCompany(e.target.value)}
                    className="rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                  />
                </div>
                <input
                  type="text"
                  placeholder="Email or Phone Number"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                />
                <textarea
                  rows={2}
                  placeholder="Optional notes (e.g. Microsoft domain, start date)"
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
                />
              </div>
            </>
          )}
        </div>

        {/* Drawer Action Footer */}
        {items.length > 0 && (
          <div className="border-t border-slate-200 bg-slate-50 px-6 py-4 space-y-2.5">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-md bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
              >
                <MessageSquare className="h-4 w-4" />
                <span>Send via WhatsApp</span>
              </a>

              <a
                href={mailtoHref}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-800"
              >
                <Mail className="h-4 w-4" />
                <span>Send via Email</span>
              </a>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleCopySummary}
                className="inline-flex items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                {copiedSummary ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Request Text Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Plan Summary</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleCopyQuoteLink}
                className="inline-flex items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span className="text-emerald-700">Quote Link Copied</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5" />
                    <span>Copy Shareable Quote Link</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

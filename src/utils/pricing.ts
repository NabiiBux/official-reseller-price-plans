import { QuoteItem, ResellerSettings } from '../types/catalog';
import { formatMoney } from './csvParser';

export function getCustomerUnitPrice(
  srp: number,
  yourCost: number,
  settings: Pick<ResellerSettings, 'pricingBasis' | 'markupPercent'>
): number {
  const base =
    settings.pricingBasis === 'cost'
      ? yourCost > 0
        ? yourCost
        : srp
      : srp > 0
      ? srp
      : yourCost;

  if (base <= 0) return 0;
  if (!settings.markupPercent) return Math.round(base * 100) / 100;
  const adjusted = base * (1 + settings.markupPercent / 100);
  return Math.max(0, Math.round(adjusted * 100) / 100);
}

export interface QuoteTotals {
  monthlyRecurringCustomer: number;
  yearlyRecurringCustomer: number;
  triennialRecurringCustomer: number;
  oneTimeCustomer: number;
  monthlyRecurringCost: number;
  yearlyRecurringCost: number;
  triennialRecurringCost: number;
  oneTimeCost: number;
  totalCustomerSeats: number;
}

export function calculateQuoteTotals(
  items: QuoteItem[],
  settings: Pick<ResellerSettings, 'pricingBasis' | 'markupPercent'>
): QuoteTotals {
  const totals: QuoteTotals = {
    monthlyRecurringCustomer: 0,
    yearlyRecurringCustomer: 0,
    triennialRecurringCustomer: 0,
    oneTimeCustomer: 0,
    monthlyRecurringCost: 0,
    yearlyRecurringCost: 0,
    triennialRecurringCost: 0,
    oneTimeCost: 0,
    totalCustomerSeats: 0,
  };

  for (const item of items) {
    const unitPrice = getCustomerUnitPrice(item.srp, item.yourCost, settings);
    const lineCustomer = unitPrice * item.quantity;
    const lineCost = item.yourCost * item.quantity;
    totals.totalCustomerSeats += item.quantity;

    const cycle = item.billingCycle.toLowerCase();
    if (cycle === 'monthly') {
      totals.monthlyRecurringCustomer += lineCustomer;
      totals.monthlyRecurringCost += lineCost;
    } else if (cycle === 'yearly') {
      totals.yearlyRecurringCustomer += lineCustomer;
      totals.yearlyRecurringCost += lineCost;
    } else if (cycle === 'triennial') {
      totals.triennialRecurringCustomer += lineCustomer;
      totals.triennialRecurringCost += lineCost;
    } else {
      totals.oneTimeCustomer += lineCustomer;
      totals.oneTimeCost += lineCost;
    }
  }

  return totals;
}

export function formatQuotePlainText(options: {
  items: QuoteItem[];
  settings: ResellerSettings;
  customerName: string;
  customerCompany: string;
  customerEmail: string;
  customerNotes: string;
  quoteUrl: string;
  includeResellerCosts?: boolean;
}): string {
  const {
    items,
    settings,
    customerName,
    customerCompany,
    customerEmail,
    customerNotes,
    quoteUrl,
    includeResellerCosts = false,
  } = options;

  const totals = calculateQuoteTotals(items, settings);
  const lines: string[] = [];

  lines.push(`PLAN REQUEST — ${settings.companyName || 'GNB Mentor'}`);
  if (customerName || customerCompany || customerEmail) {
    lines.push('');
    if (customerName) lines.push(`Customer: ${customerName}`);
    if (customerCompany) lines.push(`Company: ${customerCompany}`);
    if (customerEmail) lines.push(`Email / Phone: ${customerEmail}`);
  }

  lines.push('');
  lines.push('Selected Licenses:');
  lines.push('----------------------------------------');

  items.forEach((item, idx) => {
    const unitPrice = getCustomerUnitPrice(item.srp, item.yourCost, settings);
    const lineTotal = unitPrice * item.quantity;
    lines.push(`${idx + 1}. ${item.offerName}`);
    lines.push(`   SKU: ${item.sku}`);
    lines.push(`   Billing: ${item.billingLabel}`);
    lines.push(
      `   Qty: ${item.quantity} × ${formatMoney(unitPrice, item.currency)}${item.priceSuffix} = ${formatMoney(lineTotal, item.currency)}${item.priceSuffix}`
    );
    if (includeResellerCosts) {
      const costTotal = item.yourCost * item.quantity;
      lines.push(
        `   [Distributor Cost]: ${formatMoney(item.yourCost, item.currency)}/unit (${formatMoney(costTotal, item.currency)} total)`
      );
    }
  });

  lines.push('----------------------------------------');
  if (totals.monthlyRecurringCustomer > 0) {
    lines.push(
      `Monthly Recurring Total: ${formatMoney(totals.monthlyRecurringCustomer)}/mo`
    );
  }
  if (totals.yearlyRecurringCustomer > 0) {
    lines.push(
      `Annual Billing Total: ${formatMoney(totals.yearlyRecurringCustomer)}/yr`
    );
  }
  if (totals.triennialRecurringCustomer > 0) {
    lines.push(
      `3-Year Billing Total: ${formatMoney(totals.triennialRecurringCustomer)}/3 yrs`
    );
  }
  if (totals.oneTimeCustomer > 0) {
    lines.push(`One-Time Total: ${formatMoney(totals.oneTimeCustomer)}`);
  }

  if (customerNotes.trim()) {
    lines.push('');
    lines.push(`Notes: ${customerNotes.trim()}`);
  }

  if (quoteUrl) {
    lines.push('');
    lines.push(`Direct Quote Link: ${quoteUrl}`);
  }

  return lines.join('\n');
}

export function buildWhatsAppHref(phone: string, text: string): string {
  const digits = phone.replace(/[^0-9]/g, '');
  const encoded = encodeURIComponent(text);
  if (digits) {
    return `https://wa.me/${digits}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}

export function buildMailtoHref(
  email: string,
  subject: string,
  body: string
): string {
  return `mailto:${encodeURIComponent(email.trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

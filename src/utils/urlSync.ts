import { CategoryType, QuoteItem, ResellerSettings, SegmentType } from '../types/catalog';

export const DEFAULT_RESELLER_SETTINGS: ResellerSettings = {
  companyName: 'GNB Mentor',
  contactName: 'GNB Mentor Admin',
  whatsappNumber: '+923023167793',
  email: 'admin@gnbmentor.com',
  websiteUrl: 'https://gnbmentor.com',
  contactPageUrl: 'https://gnbmentor.com/contact/',
  location: 'Grow with NabiBux, Mithi / Badin (69230), Pakistan',
  welcomeNote:
    'Authorized Microsoft & Google Workspace Reseller. Search any license plan below, compare billing options, and send your selection directly to us for fast provisioning.',
  pricingBasis: 'cost',
  markupPercent: 25,
};

const SETTINGS_STORAGE_KEY = 'gnb_mentor_reseller_settings_v2';
const QUOTE_STORAGE_KEY = 'cloudplan_quote_items_v1';
const CUSTOM_CSV_STORAGE_KEY = 'cloudplan_custom_csv_v1';
const CUSTOM_CSV_META_KEY = 'cloudplan_custom_csv_meta_v1';

export function loadResellerSettings(): ResellerSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_RESELLER_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_RESELLER_SETTINGS,
      ...parsed,
      contactPageUrl:
        parsed?.contactPageUrl || DEFAULT_RESELLER_SETTINGS.contactPageUrl,
    };
  } catch {
    return DEFAULT_RESELLER_SETTINGS;
  }
}

export function saveResellerSettings(settings: ResellerSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSavedQuoteSkuPairs(): Array<{ sku: string; qty: number }> {
  try {
    const raw = localStorage.getItem(QUOTE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x) => typeof x?.sku === 'string' && typeof x?.qty === 'number' && x.qty > 0
    );
  } catch {
    return [];
  }
}

export function saveQuoteSkuPairs(items: QuoteItem[]): void {
  try {
    const compact = items.map((i) => ({ sku: i.sku, qty: i.quantity }));
    localStorage.setItem(QUOTE_STORAGE_KEY, JSON.stringify(compact));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCustomCsv(): { csv: string; fileName: string; updatedAt: string } | null {
  try {
    const csv = localStorage.getItem(CUSTOM_CSV_STORAGE_KEY);
    const metaRaw = localStorage.getItem(CUSTOM_CSV_META_KEY);
    if (!csv) return null;
    const meta = metaRaw ? JSON.parse(metaRaw) : {};
    return {
      csv,
      fileName: meta.fileName || 'custom-pricelist.csv',
      updatedAt: meta.updatedAt || '',
    };
  } catch {
    return null;
  }
}

export function saveCustomCsv(csv: string, fileName: string): void {
  try {
    localStorage.setItem(CUSTOM_CSV_STORAGE_KEY, csv);
    localStorage.setItem(
      CUSTOM_CSV_META_KEY,
      JSON.stringify({ fileName, updatedAt: new Date().toISOString() })
    );
  } catch {
    // Ignore quota errors
  }
}

export function clearCustomCsv(): void {
  try {
    localStorage.removeItem(CUSTOM_CSV_STORAGE_KEY);
    localStorage.removeItem(CUSTOM_CSV_META_KEY);
  } catch {
    // Ignore
  }
}

export interface UrlFilterState {
  q?: string;
  category?: CategoryType | 'All';
  segment?: SegmentType | 'All';
  family?: string;
  sku?: string;
  quotePairs?: Array<{ sku: string; qty: number }>;
  reseller?: boolean;
}

export function readUrlState(): UrlFilterState {
  const params = new URLSearchParams(window.location.search);
  const quoteParam = params.get('quote');
  const quotePairs: Array<{ sku: string; qty: number }> = [];

  if (quoteParam) {
    for (const part of quoteParam.split(',')) {
      const [sku, qtyStr] = part.split(':');
      const qty = Math.max(1, Number.parseInt(qtyStr || '1', 10) || 1);
      if (sku && sku.trim()) {
        quotePairs.push({ sku: sku.trim(), qty });
      }
    }
  }

  return {
    q: params.get('q') || undefined,
    category: (params.get('cat') as CategoryType | 'All') || undefined,
    segment: (params.get('seg') as SegmentType | 'All') || undefined,
    family: params.get('family') || undefined,
    sku: params.get('sku') || undefined,
    quotePairs: quotePairs.length > 0 ? quotePairs : undefined,
    reseller: params.get('reseller') === '1',
  };
}

export function buildShareUrl(options: {
  q?: string;
  category?: string;
  segment?: string;
  family?: string;
  sku?: string;
  quoteItems?: QuoteItem[];
}): string {
  const url = new URL(window.location.href);
  url.search = '';

  if (options.q?.trim()) url.searchParams.set('q', options.q.trim());
  if (options.category && options.category !== 'All') {
    url.searchParams.set('cat', options.category);
  }
  if (options.segment && options.segment !== 'Commercial') {
    url.searchParams.set('seg', options.segment);
  }
  if (options.family && options.family !== 'All') {
    url.searchParams.set('family', options.family);
  }
  if (options.sku) {
    url.searchParams.set('sku', options.sku);
  }
  if (options.quoteItems && options.quoteItems.length > 0) {
    const encoded = options.quoteItems
      .map((item) => `${item.sku}:${item.quantity}`)
      .join(',');
    url.searchParams.set('quote', encoded);
  }

  return url.toString();
}

export function syncBrowserUrl(options: {
  q: string;
  category: string;
  segment: string;
  family: string;
  sku?: string;
  resellerMode: boolean;
}): void {
  const url = new URL(window.location.href);
  url.search = '';
  if (options.q.trim()) url.searchParams.set('q', options.q.trim());
  if (options.category !== 'All') url.searchParams.set('cat', options.category);
  if (options.segment !== 'Commercial') url.searchParams.set('seg', options.segment);
  if (options.family !== 'All') url.searchParams.set('family', options.family);
  if (options.sku) url.searchParams.set('sku', options.sku);
  if (options.resellerMode) url.searchParams.set('reseller', '1');
  window.history.replaceState({}, '', url.toString());
}

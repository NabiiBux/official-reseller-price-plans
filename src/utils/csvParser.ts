import {
  CatalogSummary,
  CategoryType,
  GroupedProduct,
  ProductVariant,
  RawCatalogRow,
  SegmentType,
} from '../types/catalog';

const BILLING_SUFFIX_RE =
  /\s*-\s*(Annual paid monthly|Triennial paid monthly|Triennial paid yearly|Monthly|Yearly|Triennial)$/i;

export function sanitizeText(value: string): string {
  if (!value) return '';
  return value
    .replace(/\u0013/g, ' – ')
    .replace(/\u000b/g, ' ')
    .replace(/\ufffd/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function sanitizePrice(value: string): number {
  if (!value) return 0;
  const cleaned = value.replace(/[^0-9.-]/g, '');
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function parseCsvMatrix(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') {
        i++;
      }
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

export function classifySegment(offerFamily: string, offerName: string): SegmentType {
  const familyLower = offerFamily.toLowerCase();
  const nameLower = offerName.toLowerCase();

  if (familyLower.includes('(est)')) {
    return 'Extended Term (EST)';
  }
  if (familyLower.includes('education') || /\beducation\b|\bstudent\b|\bfaculty\b/i.test(nameLower)) {
    return 'Education';
  }
  if (familyLower.includes('nonprofit') || /\bnonprofit\b|\bnon-profit\b/i.test(nameLower)) {
    return 'Nonprofit';
  }
  if (familyLower.includes('gcc') || /\bgcc\b/i.test(nameLower)) {
    return 'Government (GCC)';
  }
  return 'Commercial';
}

export function classifyCategory(offerFamily: string): CategoryType {
  const f = offerFamily.toLowerCase();
  if (f.includes('google workspace')) {
    return 'Google Workspace';
  }
  if (f.includes('microsoft 365') || f.includes('hosted exchange')) {
    return 'Microsoft 365';
  }
  if (f.includes('dynamics 365')) {
    return 'Dynamics 365';
  }
  if (f.includes('power platform')) {
    return 'Power Platform';
  }
  if (f.includes('azure') || f.includes('vmware')) {
    return 'Azure & Virtual Desktop';
  }
  if (f.includes('perpetual') || f.includes('software subscription')) {
    return 'Windows, Server & Perpetual';
  }
  if (
    f.includes('security') ||
    f.includes('sentinelone') ||
    f.includes('backup') ||
    f === 'c2'
  ) {
    return 'Security & Backup';
  }
  return 'Business Apps & Voice';
}

function getBillingMeta(commitmentTerm: string, billingCycle: string): {
  billingLabel: string;
  shortBillingLabel: string;
  priceSuffix: string;
  sortOrder: number;
} {
  const term = commitmentTerm.trim().toLowerCase();
  const cycle = billingCycle.trim().toLowerCase();

  if (cycle === 'one time' || term === 'none') {
    return {
      billingLabel: 'One-Time License / Setup',
      shortBillingLabel: 'One-Time',
      priceSuffix: 'one-time',
      sortOrder: 6,
    };
  }
  if (term === 'yearly' && cycle === 'monthly') {
    return {
      billingLabel: 'Annual Commitment · Billed Monthly',
      shortBillingLabel: 'Annual / mo',
      priceSuffix: '/mo',
      sortOrder: 1,
    };
  }
  if (term === 'monthly' && cycle === 'monthly') {
    return {
      billingLabel: 'Monthly Commitment · Cancel Anytime',
      shortBillingLabel: 'Monthly',
      priceSuffix: '/mo',
      sortOrder: 2,
    };
  }
  if (term === 'yearly' && cycle === 'yearly') {
    return {
      billingLabel: 'Annual Commitment · Billed Yearly',
      shortBillingLabel: 'Yearly',
      priceSuffix: '/yr',
      sortOrder: 3,
    };
  }
  if (term === 'triennial' && cycle === 'monthly') {
    return {
      billingLabel: '3-Year Commitment · Billed Monthly',
      shortBillingLabel: '3-Yr / mo',
      priceSuffix: '/mo',
      sortOrder: 4,
    };
  }
  if (term === 'triennial' && cycle === 'yearly') {
    return {
      billingLabel: '3-Year Commitment · Billed Yearly',
      shortBillingLabel: '3-Yr / yr',
      priceSuffix: '/yr',
      sortOrder: 5,
    };
  }
  if (term === 'triennial' && cycle === 'triennial') {
    return {
      billingLabel: '3-Year Commitment · Billed Upfront',
      shortBillingLabel: '3-Year',
      priceSuffix: '/3 yrs',
      sortOrder: 6,
    };
  }
  if (term === 'open' && cycle === 'monthly') {
    return {
      billingLabel: 'Pay-As-You-Go · Billed Monthly',
      shortBillingLabel: 'Monthly',
      priceSuffix: '/mo',
      sortOrder: 2,
    };
  }
  if (cycle === 'yearly') {
    return {
      billingLabel: `${commitmentTerm} Commitment · Billed Yearly`,
      shortBillingLabel: 'Yearly',
      priceSuffix: '/yr',
      sortOrder: 5,
    };
  }
  return {
    billingLabel: `${commitmentTerm} · ${billingCycle}`,
    shortBillingLabel: billingCycle || 'Standard',
    priceSuffix: cycle === 'monthly' ? '/mo' : '',
    sortOrder: 7,
  };
}

function computePopularityScore(baseName: string, offerFamily: string, category: CategoryType): number {
  let score = 0;
  const n = baseName.toLowerCase();

  if (offerFamily === 'Top Microsoft 365 (NCE)') score += 120;
  else if (category === 'Google Workspace') score += 110;
  else if (offerFamily === 'Microsoft 365 (NCE)') score += 85;
  else if (category === 'Microsoft 365') score += 50;
  else if (category === 'Security & Backup') score += 40;
  else if (category === 'Azure & Virtual Desktop') score += 35;
  else if (category === 'Dynamics 365') score += 30;
  else if (category === 'Windows, Server & Perpetual') score += 28;

  if (/google workspace business (starter|standard|plus)/i.test(n)) score += 95;
  if (/google workspace enterprise (standard|plus)/i.test(n)) score += 80;
  if (/business basic|business standard|business premium/i.test(n)) score += 90;
  if (/microsoft 365 (e3|e5|f1|f3)/i.test(n)) score += 75;
  if (/office 365 (e1|e3|e5)/i.test(n)) score += 65;
  if (/exchange online plan [12]/i.test(n)) score += 60;
  if (/copilot/i.test(n)) score += 55;
  if (/apps for business|apps for enterprise/i.test(n)) score += 50;
  if (/visio|project plan|teams/i.test(n)) score += 42;
  if (/defender|entra|intune|sentinelone|veeam|acronis/i.test(n)) score += 45;
  if (/archived user|add-on|add on|extra storage|10-year|no teams|eea/i.test(n)) score -= 22;
  if (/promo/i.test(n)) score -= 5;

  return score;
}

export function stripBillingSuffix(offerName: string): string {
  const clean = sanitizeText(offerName);
  const stripped = clean.replace(BILLING_SUFFIX_RE, '').trim();
  return stripped || clean;
}

export function parseCatalogCsv(csvText: string): {
  products: GroupedProduct[];
  rawRows: RawCatalogRow[];
  skuIndex: Map<string, { product: GroupedProduct; variant: ProductVariant }>;
  summary: CatalogSummary;
} {
  const matrix = parseCsvMatrix(csvText);
  if (matrix.length <= 1) {
    return {
      products: [],
      rawRows: [],
      skuIndex: new Map(),
      summary: {
        totalRawRows: 0,
        totalGroupedProducts: 0,
        families: [],
        categories: [],
        segments: [],
      },
    };
  }

  const header = matrix[0].map((h) => sanitizeText(h).toLowerCase());
  const colIndex = {
    offerFamily: header.indexOf('offer family'),
    offerName: header.indexOf('offer name'),
    sku: header.indexOf('sku'),
    productType: header.indexOf('product type'),
    parent: header.indexOf('parent'),
    commitmentTerm: header.indexOf('commitment term'),
    billingCycle: header.indexOf('billing cycle'),
    srp: header.indexOf('srp'),
    yourCost: header.indexOf('your cost'),
    currency: header.indexOf('currency'),
  };

  const rawRows: RawCatalogRow[] = [];
  const usageMetersByParent = new Map<string, RawCatalogRow[]>();

  for (let i = 1; i < matrix.length; i++) {
    const cols = matrix[i];
    if (!cols || cols.length < 8) continue;

    const offerFamily = sanitizeText(cols[colIndex.offerFamily] ?? cols[0] ?? '');
    const offerName = sanitizeText(cols[colIndex.offerName] ?? cols[1] ?? '');
    const sku = sanitizeText(cols[colIndex.sku] ?? cols[2] ?? '');
    if (!offerFamily || !offerName || !sku) continue;

    const productType = sanitizeText(cols[colIndex.productType] ?? cols[3] ?? 'Base Product');
    const parentSku = sanitizeText(cols[colIndex.parent] ?? cols[4] ?? '');
    const commitmentTerm = sanitizeText(cols[colIndex.commitmentTerm] ?? cols[5] ?? 'Open');
    const billingCycle = sanitizeText(cols[colIndex.billingCycle] ?? cols[6] ?? 'Monthly');
    const srp = sanitizePrice(cols[colIndex.srp] ?? cols[7] ?? '0');
    const yourCost = sanitizePrice(cols[colIndex.yourCost] ?? cols[8] ?? '0');
    const currency = sanitizeText(cols[colIndex.currency] ?? cols[9] ?? 'USD') || 'USD';

    const row: RawCatalogRow = {
      id: `${i}-${sku}`,
      offerFamily,
      offerName,
      sku,
      productType,
      parentSku,
      commitmentTerm,
      billingCycle,
      srp,
      yourCost,
      currency,
    };

    rawRows.push(row);

    if (productType.toLowerCase() === 'usage meter' && parentSku) {
      const existing = usageMetersByParent.get(parentSku) ?? [];
      existing.push(row);
      usageMetersByParent.set(parentSku, existing);
    }
  }

  const groupMap = new Map<
    string,
    {
      baseName: string;
      offerFamily: string;
      category: CategoryType;
      segment: SegmentType;
      variants: ProductVariant[];
    }
  >();

  for (const row of rawRows) {
    // Usage meters with a known parent SKU are attached to their parent product variant
    // so customers don't see orphan meter rows in the main catalog.
    if (row.productType.toLowerCase() === 'usage meter' && row.parentSku) {
      continue;
    }

    const baseName = stripBillingSuffix(row.offerName);
    const groupKey = `${row.offerFamily}|||${baseName.toLowerCase()}`;
    const meta = getBillingMeta(row.commitmentTerm, row.billingCycle);

    const variant: ProductVariant = {
      id: row.id,
      sku: row.sku,
      offerName: row.offerName,
      offerFamily: row.offerFamily,
      productType: row.productType,
      parentSku: row.parentSku,
      commitmentTerm: row.commitmentTerm,
      billingCycle: row.billingCycle,
      billingLabel: meta.billingLabel,
      shortBillingLabel: meta.shortBillingLabel,
      priceSuffix: meta.priceSuffix,
      srp: row.srp,
      yourCost: row.yourCost,
      currency: row.currency,
      sortOrder: meta.sortOrder,
      usageMeters: usageMetersByParent.get(row.sku) ?? [],
    };

    const existingGroup = groupMap.get(groupKey);
    if (existingGroup) {
      existingGroup.variants.push(variant);
    } else {
      groupMap.set(groupKey, {
        baseName,
        offerFamily: row.offerFamily,
        category: classifyCategory(row.offerFamily),
        segment: classifySegment(row.offerFamily, baseName),
        variants: [variant],
      });
    }
  }

  const products: GroupedProduct[] = [];
  const skuIndex = new Map<string, { product: GroupedProduct; variant: ProductVariant }>();
  const familySet = new Set<string>();
  const categorySet = new Set<CategoryType>();
  const segmentSet = new Set<SegmentType>();

  for (const [key, g] of groupMap.entries()) {
    g.variants.sort((a, b) => a.sortOrder - b.sortOrder || a.srp - b.srp);
    const defaultVariant = g.variants[0];
    const srps = g.variants.map((v) => v.srp);
    const costs = g.variants.map((v) => v.yourCost);
    const minCost = Math.min(...costs);
    const minSrp = Math.min(...srps);
    const maxSrp = Math.max(...srps);
    const isZeroPricedOnly = g.variants.every((v) => v.srp <= 0 && v.yourCost <= 0);
    const isTopFeatured =
      g.offerFamily === 'Top Microsoft 365 (NCE)' ||
      g.offerFamily === 'Google Workspace';
    const popularityScore = computePopularityScore(g.baseName, g.offerFamily, g.category);

    const searchParts = [
      g.baseName,
      g.offerFamily,
      g.category,
      g.segment,
      ...g.variants.map((v) => `${v.sku} ${v.offerName}`),
      ...g.variants.flatMap((v) => v.usageMeters.map((m) => `${m.offerName} ${m.sku}`)),
    ];

    const product: GroupedProduct = {
      id: key,
      baseName: g.baseName,
      offerFamily: g.offerFamily,
      category: g.category,
      segment: g.segment,
      isTopFeatured,
      isZeroPricedOnly,
      variants: g.variants,
      defaultVariantId: defaultVariant.id,
      minCost,
      minSrp,
      maxSrp,
      popularityScore,
      searchText: searchParts.join(' ').toLowerCase(),
    };

    products.push(product);
    familySet.add(g.offerFamily);
    categorySet.add(g.category);
    segmentSet.add(g.segment);

    for (const variant of g.variants) {
      if (!skuIndex.has(variant.sku.toLowerCase())) {
        skuIndex.set(variant.sku.toLowerCase(), { product, variant });
      }
    }
  }

  products.sort(
    (a, b) =>
      b.popularityScore - a.popularityScore || a.baseName.localeCompare(b.baseName)
  );

  return {
    products,
    rawRows,
    skuIndex,
    summary: {
      totalRawRows: rawRows.length,
      totalGroupedProducts: products.length,
      families: Array.from(familySet).sort(),
      categories: Array.from(categorySet),
      segments: Array.from(segmentSet),
    },
  };
}

export function formatMoney(amount: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function expandSearchTokens(query: string): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const tokens = q.split(/\s+/).filter(Boolean);
  return tokens.map((tok) => {
    if (tok === 'o365') return '(o365|office 365|m365|microsoft 365)';
    if (tok === 'm365') return '(m365|microsoft 365)';
    if (tok === 'd365') return '(d365|dynamics 365)';
    if (tok === 'avd') return '(avd|azure virtual desktop)';
    return tok;
  });
}

export function matchesCatalogQuery(product: GroupedProduct, query: string): boolean {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return true;

  const tokens = trimmed.split(/\s+/).filter(Boolean);
  return tokens.every((tok) => {
    if (tok === 'o365') {
      return (
        product.searchText.includes('o365') ||
        product.searchText.includes('office 365') ||
        product.searchText.includes('m365') ||
        product.searchText.includes('microsoft 365')
      );
    }
    if (tok === 'm365') {
      return (
        product.searchText.includes('m365') ||
        product.searchText.includes('microsoft 365')
      );
    }
    if (tok === 'd365') {
      return (
        product.searchText.includes('d365') ||
        product.searchText.includes('dynamics 365')
      );
    }
    if (tok === 'avd') {
      return (
        product.searchText.includes('avd') ||
        product.searchText.includes('azure virtual desktop')
      );
    }
    return product.searchText.includes(tok);
  });
}

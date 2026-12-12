export type SegmentType =
  | 'Commercial'
  | 'Education'
  | 'Nonprofit'
  | 'Government (GCC)'
  | 'Extended Term (EST)';

export type CategoryType =
  | 'Microsoft 365'
  | 'Google Workspace'
  | 'Dynamics 365'
  | 'Power Platform'
  | 'Azure & Virtual Desktop'
  | 'Windows, Server & Perpetual'
  | 'Security & Backup'
  | 'Business Apps & Voice';

export interface RawCatalogRow {
  id: string;
  offerFamily: string;
  offerName: string;
  sku: string;
  productType: 'Base Product' | 'Usage Meter' | string;
  parentSku: string;
  commitmentTerm: string;
  billingCycle: string;
  srp: number;
  yourCost: number;
  currency: string;
}

export interface ProductVariant {
  id: string;
  sku: string;
  offerName: string;
  offerFamily: string;
  productType: string;
  parentSku: string;
  commitmentTerm: string;
  billingCycle: string;
  billingLabel: string;
  shortBillingLabel: string;
  priceSuffix: string;
  srp: number;
  yourCost: number;
  currency: string;
  sortOrder: number;
  usageMeters: RawCatalogRow[];
}

export interface GroupedProduct {
  id: string;
  baseName: string;
  offerFamily: string;
  category: CategoryType;
  segment: SegmentType;
  isTopFeatured: boolean;
  isZeroPricedOnly: boolean;
  variants: ProductVariant[];
  defaultVariantId: string;
  minCost: number;
  minSrp: number;
  maxSrp: number;
  popularityScore: number;
  searchText: string;
}

export interface QuoteItem {
  sku: string;
  variantId: string;
  productId: string;
  baseName: string;
  offerName: string;
  offerFamily: string;
  billingLabel: string;
  priceSuffix: string;
  commitmentTerm: string;
  billingCycle: string;
  srp: number;
  yourCost: number;
  currency: string;
  quantity: number;
}

export interface ResellerSettings {
  companyName: string;
  contactName: string;
  whatsappNumber: string;
  email: string;
  websiteUrl: string;
  contactPageUrl: string;
  location: string;
  welcomeNote: string;
  pricingBasis: 'cost' | 'srp';
  markupPercent: number;
}

export interface CatalogSummary {
  totalRawRows: number;
  totalGroupedProducts: number;
  families: string[];
  categories: CategoryType[];
  segments: SegmentType[];
}

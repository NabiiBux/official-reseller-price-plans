import { GroupedProduct, ProductVariant } from '../types/catalog';

export interface PlanExplanation {
  unitLabel: string;
  badgesSummary: string;
  notes: Array<{ term: string; meaning: string }>;
}

export function explainPlanTerms(
  product: GroupedProduct,
  variant: ProductVariant
): PlanExplanation {
  const nameLower = `${product.baseName} ${variant.offerName}`.toLowerCase();
  const familyLower = product.offerFamily.toLowerCase();
  const notes: Array<{ term: string; meaning: string }> = [];

  // 1. Unit / Per-user detection
  let unitLabel = 'Price per user (seat)';
  if (/\(gb\)|per gb|\bgb\b/i.test(nameLower)) {
    unitLabel = 'Price per GB storage';
  } else if (/\(tb\)|terabytes|\btb\b/i.test(nameLower)) {
    unitLabel = 'Price per TB storage';
  } else if (/host pool|golden image|setup|migration/i.test(nameLower)) {
    unitLabel = 'Price per setup / host pool';
  } else if (/server|core|device|endpoint|workstation|vm\b|node\b/i.test(nameLower)) {
    unitLabel = 'Price per device / server / license';
  } else if (/add-on|add on/i.test(nameLower)) {
    unitLabel = 'Add-on license per user (requires base plan)';
  }

  // 2. NCE / EST / Legacy explanation
  if (familyLower.includes('(nce)') || nameLower.includes('(nce)')) {
    notes.push({
      term: 'NCE (New Commerce Experience)',
      meaning:
        "Microsoft's standard commercial license model. Annual terms lock in lower per-user rates; Monthly terms allow flexible cancellation.",
    });
  } else if (familyLower.includes('(est)')) {
    notes.push({
      term: 'EST (Extended Service Term)',
      meaning:
        'Temporary month-to-month grace extension after an annual NCE term expires (higher rate).',
    });
  } else if (familyLower.includes('(legacy)')) {
    notes.push({
      term: 'Legacy Plan',
      meaning: 'Older Microsoft CSP catalog item. Prefer (NCE) for new orders.',
    });
  }

  // 3. No Teams vs Teams clarification
  if (/\(no teams\)/i.test(nameLower)) {
    notes.push({
      term: 'No Teams (App Excluded)',
      meaning:
        'Supports multiple users, NOT single-user only—it simply excludes the Microsoft Teams chat/video app for a lower price.',
    });
  } else if (
    product.category === 'Microsoft 365' &&
    /business basic|business standard|business premium|microsoft 365 (e3|e5|f1|f3)|office 365/i.test(
      nameLower
    )
  ) {
    notes.push({
      term: 'Includes Microsoft Teams',
      meaning:
        'Includes the Microsoft Teams video meetings & chat app alongside your Microsoft 365 apps.',
    });
  }

  // 4. Google Workspace clarity
  if (product.category === 'Google Workspace') {
    if (/archived user/i.test(nameLower)) {
      notes.push({
        term: 'Archived User',
        meaning:
          'Retains emails & Drive data for former employees at a reduced cost without active inbox access.',
      });
    } else {
      notes.push({
        term: 'Per-User Business Seat',
        meaning:
          'Includes custom domain Gmail, Google Drive, Meet, Docs, and admin controls per user.',
      });
    }
  }

  // 5. Commitment & Billing explanation
  const term = variant.commitmentTerm.toLowerCase();
  const cycle = variant.billingCycle.toLowerCase();
  if (term === 'yearly' && cycle === 'monthly') {
    notes.push({
      term: 'Annual Commitment · Billed Monthly',
      meaning:
        '1-year subscription commitment paid in 12 monthly installments (~16% cheaper than Monthly commitment).',
    });
  } else if (term === 'monthly' && cycle === 'monthly') {
    notes.push({
      term: 'Monthly Commitment',
      meaning:
        'Flexible month-to-month plan with no annual lock-in; you can reduce or cancel seats monthly.',
    });
  } else if (term === 'yearly' && cycle === 'yearly') {
    notes.push({
      term: 'Annual Commitment · Billed Yearly',
      meaning: 'Full 1-year license paid upfront once per year.',
    });
  } else if (term === 'triennial') {
    notes.push({
      term: '3-Year Commitment',
      meaning: '36-month price lock commitment.',
    });
  }

  // Build concise 1-line summary for cards
  const summaryParts: string[] = [unitLabel];
  if (/\(no teams\)/i.test(nameLower)) {
    summaryParts.push('Excludes Microsoft Teams app');
  } else if (
    product.category === 'Microsoft 365' &&
    /business basic|business standard|business premium|microsoft 365 (e3|e5|f1|f3)/i.test(
      nameLower
    )
  ) {
    summaryParts.push('Includes Microsoft Teams');
  }
  if (familyLower.includes('(nce)') || nameLower.includes('(nce)')) {
    summaryParts.push('NCE Standard');
  }

  return {
    unitLabel,
    badgesSummary: summaryParts.join(' · '),
    notes,
  };
}

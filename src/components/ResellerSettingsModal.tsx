import { Check, Eye, EyeOff, Link2, RotateCcw, Upload, X } from 'lucide-react';
import { ChangeEvent, useEffect, useState } from 'react';
import { ResellerSettings } from '../types/catalog';
import { DEFAULT_RESELLER_SETTINGS } from '../utils/urlSync';

interface ResellerSettingsModalProps {
  open: boolean;
  settings: ResellerSettings;
  resellerMode: boolean;
  customCsvMeta: { fileName: string; updatedAt: string } | null;
  totalCatalogRows: number;
  totalGroupedPlans: number;
  onClose: () => void;
  onSaveSettings: (next: ResellerSettings) => void;
  onToggleResellerMode: (enabled: boolean) => void;
  onUploadCsv: (csvText: string, fileName: string) => void;
  onResetCsv: () => void;
  onCopyCleanCustomerLink: () => void;
}

export function ResellerSettingsModal({
  open,
  settings,
  resellerMode,
  customCsvMeta,
  totalCatalogRows,
  totalGroupedPlans,
  onClose,
  onSaveSettings,
  onToggleResellerMode,
  onUploadCsv,
  onResetCsv,
  onCopyCleanCustomerLink,
}: ResellerSettingsModalProps) {
  const [draft, setDraft] = useState<ResellerSettings>(settings);
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedCustomerLink, setCopiedCustomerLink] = useState(false);
  const [csvError, setCsvError] = useState('');

  useEffect(() => {
    if (open) {
      setDraft(settings);
      setCsvError('');
    }
  }, [open, settings]);

  if (!open) return null;

  const handleSave = () => {
    onSaveSettings(draft);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    setCsvError('');
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      if (!text.toLowerCase().includes('offer name') || !text.toLowerCase().includes('sku')) {
        setCsvError('CSV must include Offer Name, SKU, SRP, and Your Cost columns.');
        return;
      }
      onUploadCsv(text, file.name);
    } catch {
      setCsvError('Could not read the selected CSV file.');
    }
  };

  const handleCopyLink = () => {
    onCopyCleanCustomerLink();
    setCopiedCustomerLink(true);
    setTimeout(() => setCopiedCustomerLink(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reseller-settings-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2
              id="reseller-settings-title"
              className="font-display text-lg font-bold text-slate-900"
            >
              Reseller Workspace &amp; Storefront Settings
            </h2>
            <p className="text-xs text-slate-500">
              Configure your branding, contact links, wholesale visibility, and price list CSV.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reseller settings"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Reseller Mode Toggle Card */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <div>
              <p className="font-display text-sm font-semibold text-slate-900">
                Show Distributor Cost &amp; Profit Margins
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                Keep OFF when sharing screen with customers. Customer links always hide your cost.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onToggleResellerMode(!resellerMode)}
              className={`inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors ${
                resellerMode
                  ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                  : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {resellerMode ? (
                <>
                  <Eye className="h-4 w-4" />
                  <span>Reseller Costs Visible</span>
                </>
              ) : (
                <>
                  <EyeOff className="h-4 w-4" />
                  <span>Customer View Active</span>
                </>
              )}
            </button>
          </div>

          {/* Storefront Branding & Contact Details */}
          <div className="space-y-4">
            <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500">
              Your Partner Brand &amp; Direct Order Channels
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Company / Brand Name
                </label>
                <input
                  type="text"
                  value={draft.companyName}
                  onChange={(e) => setDraft({ ...draft, companyName: e.target.value })}
                  placeholder="GNB Mentor"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  WhatsApp / Phone Number
                </label>
                <input
                  type="text"
                  value={draft.whatsappNumber}
                  onChange={(e) => setDraft({ ...draft, whatsappNumber: e.target.value })}
                  placeholder="+923023167793"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Admin / Support Email
                </label>
                <input
                  type="email"
                  value={draft.email}
                  onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                  placeholder="admin@gnbmentor.com"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Website URL
                </label>
                <input
                  type="url"
                  value={draft.websiteUrl}
                  onChange={(e) => setDraft({ ...draft, websiteUrl: e.target.value })}
                  placeholder="https://gnbmentor.com"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Contact Us Page URL
                </label>
                <input
                  type="url"
                  value={draft.contactPageUrl}
                  onChange={(e) =>
                    setDraft({ ...draft, contactPageUrl: e.target.value })
                  }
                  placeholder="https://gnbmentor.com/contact/"
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Pricing Calculation Base
                </label>
                <select
                  value={draft.pricingBasis}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      pricingBasis: e.target.value as 'cost' | 'srp',
                    })
                  }
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                >
                  <option value="cost">Distributor Cost + Margin %</option>
                  <option value="srp">Distributor SRP + Adjustment %</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Reseller Margin / Markup (%)
                </label>
                <input
                  type="number"
                  step="0.5"
                  value={draft.markupPercent}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      markupPercent: Number.parseFloat(e.target.value) || 0,
                    })
                  }
                  className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Office Address / Location
              </label>
              <input
                type="text"
                value={draft.location}
                onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Customer Greeting Message
              </label>
              <textarea
                rows={2}
                value={draft.welcomeNote}
                onChange={(e) => setDraft({ ...draft, welcomeNote: e.target.value })}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-600 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setDraft(DEFAULT_RESELLER_SETTINGS)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Restore Default Text</span>
              </button>

              <button
                type="button"
                onClick={handleSave}
                className="inline-flex items-center gap-2 rounded-md bg-sky-700 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-800"
              >
                {savedNotice ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Saved Locally</span>
                  </>
                ) : (
                  <span>Save Branding Settings</span>
                )}
              </button>
            </div>
          </div>

          {/* Distributor CSV Data Management */}
          <div className="border-t border-slate-200 pt-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500">
                Distributor Price List Source
              </h3>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {totalGroupedPlans} grouped plans ({totalCatalogRows} CSV rows)
              </span>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 space-y-3">
              <p>
                Active price list:{' '}
                <strong className="text-slate-900">
                  {customCsvMeta
                    ? `${customCsvMeta.fileName} (Uploaded locally)`
                    : 'Bundled Distributor Price List (gnb-mentor-llc)'}
                </strong>
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload Updated Distributor CSV</span>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>

                {customCsvMeta && (
                  <button
                    type="button"
                    onClick={onResetCsv}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 font-medium text-rose-700 hover:bg-rose-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Revert to Default CSV</span>
                  </button>
                )}
              </div>

              {csvError && <p className="font-medium text-rose-600">{csvError}</p>}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-3.5">
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            {copiedCustomerLink ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span className="text-emerald-700">Customer Storefront Link Copied</span>
              </>
            ) : (
              <>
                <Link2 className="h-3.5 w-3.5" />
                <span>Copy Clean Customer Storefront Link</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

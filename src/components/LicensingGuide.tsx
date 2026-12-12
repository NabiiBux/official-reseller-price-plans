import { BookOpen, HelpCircle } from 'lucide-react';

const TERM_DEFINITIONS = [
  {
    term: 'NCE — New Commerce Experience',
    accent: 'border-t-blue-600',
    tagColor: 'text-blue-700',
    explanation:
      'NCE stands for New Commerce Experience (not "New Customer Experience"). It is Microsoft\'s standard commercial licensing model for all new and existing businesses, offering lower per-user pricing on 1-year commitments.',
  },
  {
    term: '(No Teams) vs Standard Plans',
    accent: 'border-t-red-600',
    tagColor: 'text-red-700',
    explanation:
      '"No Teams" does NOT mean single-user only. It supports 1 to 300+ users, and simply means the Microsoft Teams video/chat app is not included in the bundle—giving you a lower price if you use Zoom, Google Meet, or Slack.',
  },
  {
    term: 'Price Per User (Seat) vs Per Unit',
    accent: 'border-t-emerald-600',
    tagColor: 'text-emerald-700',
    explanation:
      'Microsoft 365 & Google Workspace plans are priced per user (each employee/mailbox needs 1 license). Backup & Storage items show per-GB or per-TB pricing, while setup/AVD plans are per host pool or setup.',
  },
  {
    term: 'Annual / mo vs Monthly vs Yearly',
    accent: 'border-t-sky-600',
    tagColor: 'text-sky-700',
    explanation:
      '"Annual / mo" locks a 1-year commitment paid monthly (~16% cheaper than Monthly). "Monthly" has no annual lock-in and can be canceled/reduced monthly. "Yearly" pays the full 12 months upfront.',
  },
  {
    term: 'Commercial vs Education / Nonprofit / GCC',
    accent: 'border-t-indigo-600',
    tagColor: 'text-indigo-700',
    explanation:
      'Regular businesses should choose Commercial (default). Education, Nonprofit, and Government (GCC) plans require verified organization eligibility from Microsoft.',
  },
  {
    term: 'EST (Extended Service Term)',
    accent: 'border-t-amber-500',
    tagColor: 'text-amber-700',
    explanation:
      'Temporary month-to-month grace pricing after an annual term expires without renewal. Always prefer standard (NCE) plans over (EST) for regular orders.',
  },
];

export function LicensingGuide() {
  return (
    <section
      id="licensing-guide"
      aria-labelledby="licensing-guide-heading"
      className="scroll-mt-20 border-t border-slate-200 bg-slate-50 py-12"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-700">
              <BookOpen className="h-3.5 w-3.5" />
              <span>Plain-Language Guide</span>
            </p>
            <h2
              id="licensing-guide-heading"
              className="mt-1 font-display text-xl font-bold tracking-tight text-slate-900 sm:text-2xl"
            >
              Understanding Plan Terms &amp; Pricing Labels
            </h2>
          </div>
          <p className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <HelpCircle className="h-3.5 w-3.5 text-slate-400" />
            <span>Quick reference for choosing the right Microsoft &amp; Google license</span>
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {TERM_DEFINITIONS.map((item) => (
            <div
              key={item.term}
              className={`rounded-xl border border-slate-200 border-t-4 ${item.accent} bg-white p-5 shadow-xs`}
            >
              <h3 className={`font-display text-sm font-bold ${item.tagColor}`}>
                {item.term}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 sm:text-[13px]">
                {item.explanation}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

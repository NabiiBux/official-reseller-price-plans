import { ArrowUpRight, Mail, MessageSquare, Phone } from 'lucide-react';
import { ResellerSettings } from '../types/catalog';
import { buildMailtoHref, buildWhatsAppHref } from '../utils/pricing';

interface ContactSectionProps {
  settings: ResellerSettings;
}

export function ContactSection({ settings }: ContactSectionProps) {
  const contactHref = settings.contactPageUrl || 'https://gnbmentor.com/contact/';
  const email = settings.email || 'admin@gnbmentor.com';
  const phone = settings.whatsappNumber || '+923023167793';

  const whatsappHref = buildWhatsAppHref(
    phone,
    `Hello ${settings.companyName || 'GNB Mentor'}, I am reviewing your cloud pricing catalog and need assistance.`
  );
  const mailtoHref = buildMailtoHref(
    email,
    `Licensing Question — ${settings.companyName || 'GNB Mentor'}`,
    ''
  );

  return (
    <section
      id="contact-us"
      aria-labelledby="contact-us-heading"
      className="scroll-mt-20 border-t border-slate-200 bg-white py-10"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 rounded-2xl border border-slate-200 bg-gradient-to-r from-blue-50/80 via-white to-emerald-50/70 p-6 sm:p-8 lg:flex-row lg:items-center">
          <div className="max-w-xl">
            <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
              {settings.companyName || 'GNB Mentor'} · Official Contact
            </p>
            <h2
              id="contact-us-heading"
              className="mt-1 font-display text-xl font-bold text-slate-900 sm:text-2xl"
            >
              Have questions or ready to activate your plan?
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Reach us via our official contact page, WhatsApp, or email:{' '}
              <a
                href={mailtoHref}
                className="font-mono font-medium text-slate-800 underline decoration-slate-300 underline-offset-2 hover:text-blue-700"
              >
                {email}
              </a>{' '}
              ·{' '}
              <a
                href={`tel:${phone.replace(/\s+/g, '')}`}
                className="font-mono font-medium text-slate-800 underline decoration-slate-300 underline-offset-2 hover:text-emerald-700"
              >
                {phone}
              </a>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={contactHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-blue-700"
            >
              <span>Contact Us ({contactHref.replace(/^https?:\/\//, '')})</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700"
            >
              <MessageSquare className="h-4 w-4" />
              <span>WhatsApp</span>
            </a>

            <a
              href={mailtoHref}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50"
            >
              <Mail className="h-4 w-4 text-slate-500" />
              <span>Email</span>
            </a>

            <a
              href={`tel:${phone.replace(/\s+/g, '')}`}
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50"
            >
              <Phone className="h-4 w-4 text-slate-500" />
              <span>Call</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

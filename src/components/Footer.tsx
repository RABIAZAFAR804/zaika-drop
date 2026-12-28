import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Bike,
  Check,
  Copy,
  Mail,
  MapPin,
  Maximize2,
  Phone,
  Store,
  X,
} from 'lucide-react';
import { BRAND_CONFIG } from '../config/brand';
import { ACTIVE_MARKET } from '../config/markets';
import { t } from '../i18n/strings';
import { Screen } from '../types/app';
import { WhatsAppButton } from './WhatsAppButton';

interface FooterProps {
  onNavigate: (screen: Screen) => void;
  onOpenSupport: () => void;
}

const VEHARI_AREAS = [
  'Model Town',
  'Club Road',
  'Sharqi Colony',
  'College Road',
  'Rail Bazaar',
  'DHQ Hospital Road',
];

export function Footer({ onNavigate, onOpenSupport }: FooterProps) {
  const [qrExpanded, setQrExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const webAppUrl =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://zaikadrop.pk';

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(webAppUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <footer className="mt-auto bg-gradient-to-br from-brand-magenta via-brand-strong to-brand-deep pb-24 text-on-brand-magenta md:pb-8">
      <div className="mx-auto max-w-7xl px-4 pb-8 pt-12 md:px-6">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:items-start">
          {/* Brand Column */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <img
                src={BRAND_CONFIG.logoUrl}
                alt={`${BRAND_CONFIG.name} logo`}
                className="h-10 w-10 rounded-xl object-cover shadow-sm ring-1 ring-white/25"
              />
              <div>
                <p className="font-display text-xl font-extrabold tracking-tight text-white">
                  {BRAND_CONFIG.name}
                </p>
                <p className="text-[11px] font-medium text-white/80">{ACTIVE_MARKET.defaultCity}&apos;s local delivery</p>
              </div>
            </div>
            <p className="max-w-xs text-sm leading-relaxed text-white/85">
              Fresh biryani, karahi, fast food, daily groceries, farm produce, sweets, and
              medicines delivered fast across {ACTIVE_MARKET.defaultCity}.
            </p>
            <div className="space-y-1.5 pt-1 text-xs text-white/85">
              <p className="flex items-center gap-2 tabular-nums">
                <Phone className="h-3.5 w-3.5 text-white/75" />
                <span>{BRAND_CONFIG.supportPhone}</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-white/75" />
                <span>{BRAND_CONFIG.supportEmail}</span>
              </p>
            </div>
            <div className="flex items-center gap-2.5 pt-2">
              <WhatsAppButton />
              <span className="text-xs font-semibold text-white/90">WhatsApp Support</span>
            </div>
          </div>

          {/* Partner & Rider Links */}
          <div className="space-y-3">
            <h3 className="font-headline text-sm font-bold uppercase tracking-wider text-white">
              {t('growWithUs')}
            </h3>
            <ul className="space-y-2.5 text-sm text-white/85">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('partner')}
                  className="inline-flex items-center gap-2 transition-colors hover:text-white cursor-pointer"
                >
                  <Store className="h-4 w-4 text-white/75" />
                  <span>{t('becomePartner')}</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('partner')}
                  className="inline-flex items-center gap-2 transition-colors hover:text-white cursor-pointer"
                >
                  <Bike className="h-4 w-4 text-white/75" />
                  <span>{t('rideWithUs')}</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('tracking')}
                  className="transition-colors hover:text-white cursor-pointer"
                >
                  Track Active Order
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenSupport}
                  className="transition-colors hover:text-white cursor-pointer"
                >
                  24/7 Customer Support
                </button>
              </li>
            </ul>
          </div>

          {/* Delivery areas / service cities */}
          <div className="space-y-3">
            <h3 className="font-headline text-sm font-bold uppercase tracking-wider text-white">
              {t('deliveringIn')} {ACTIVE_MARKET.defaultCity}
            </h3>
            <ul className="grid grid-cols-1 gap-2 text-sm text-white/85 sm:grid-cols-2 lg:grid-cols-1">
              {(ACTIVE_MARKET.defaultCity === 'Vehari' ? VEHARI_AREAS : ACTIVE_MARKET.cities).map((area) => (
                <li key={area} className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-white/70" />
                  <span>{area}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Adjustable Responsive Web App QR Code */}
          <div className="space-y-3">
            <h3 className="font-headline text-sm font-bold uppercase tracking-wider text-white">
              {t('openOnPhone')}
            </h3>
            <div className="flex w-full max-w-[260px] items-center gap-3.5 rounded-2xl border border-white/20 bg-white/10 p-3.5 backdrop-blur-xs">
              <button
                type="button"
                onClick={() => setQrExpanded(true)}
                aria-label="Enlarge QR code"
                title="Click to enlarge QR code"
                className="group relative shrink-0 rounded-xl bg-white p-2 shadow-sm transition-transform hover:scale-105 cursor-pointer"
              >
                <QRCodeSVG
                  value={webAppUrl}
                  size={76}
                  level="M"
                  fgColor="#0F3D21"
                  bgColor="#FFFFFF"
                />
                <span className="absolute bottom-1 right-1 inline-flex h-5 w-5 items-center justify-center rounded-md bg-brand-magenta text-white opacity-0 transition-opacity group-hover:opacity-100">
                  <Maximize2 className="h-3 w-3" />
                </span>
              </button>

              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <p className="text-xs font-bold leading-snug text-white">
                  Scan to open {BRAND_CONFIG.name}
                </p>
                <p className="text-[11px] leading-snug text-white/75">
                  Instant web app — no download needed.
                </p>
                <button
                  type="button"
                  onClick={() => void handleCopyUrl()}
                  className="mt-0.5 inline-flex w-fit items-center gap-1 rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-white/30 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Copy link</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/20 pt-6 text-xs text-white/80 sm:flex-row">
          <p>
            © {new Date().getFullYear()} {BRAND_CONFIG.name}. All rights reserved.
          </p>
          <p>Serving {ACTIVE_MARKET.defaultCity} · {ACTIVE_MARKET.paymentMethods.map((m) => m.label).join(', ')}</p>
        </div>
      </div>

      {/* Enlarged QR Code Modal */}
      {qrExpanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Scan QR code for ${BRAND_CONFIG.name}`}
          onClick={() => setQrExpanded(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xs rounded-3xl bg-white p-6 text-center text-slate-900 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="font-display text-lg font-extrabold text-[#14532D]">
                {BRAND_CONFIG.name}
              </span>
              <button
                type="button"
                onClick={() => setQrExpanded(false)}
                aria-label="Close QR code"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mx-auto flex w-fit items-center justify-center rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs">
              <QRCodeSVG
                value={webAppUrl}
                size={196}
                level="M"
                fgColor="#14532D"
                bgColor="#FFFFFF"
              />
            </div>
            <p className="mt-4 text-xs font-medium text-slate-600">
              Point your phone camera here to open the live {BRAND_CONFIG.name} web app in {ACTIVE_MARKET.defaultCity}.
            </p>
            <button
              type="button"
              onClick={() => void handleCopyUrl()}
              className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#14532D] py-2.5 text-xs font-bold text-white hover:bg-[#166534] cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Link Copied!' : 'Copy Web App Link'}</span>
            </button>
          </div>
        </div>
      )}
    </footer>
  );
}

import { BRAND_CONFIG } from '../config/brand';

interface WhatsAppButtonProps {
  className?: string;
}

export function WhatsAppButton({ className = '' }: WhatsAppButtonProps) {
  const digits = BRAND_CONFIG.supportPhone.replace(/\D/g, '');
  const message = encodeURIComponent(
    `Assalam-o-Alaikum ${BRAND_CONFIG.name}! I need help with my order in ${BRAND_CONFIG.defaultCity}.`
  );
  const href = `https://wa.me/${digits}?text=${message}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Chat with ${BRAND_CONFIG.name} on WhatsApp`}
      title="Chat on WhatsApp"
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white shadow-md ring-2 ring-white/25 transition-transform hover:scale-105 hover:bg-[#1EBE5D] active:scale-95 ${className}`}
    >
      <svg
        viewBox="0 0 32 32"
        className="h-5 w-5 fill-current"
        aria-hidden="true"
      >
        <path d="M16.002 3.2c-7.07 0-12.8 5.73-12.8 12.8 0 2.25.588 4.45 1.706 6.39L3.1 28.8l6.58-1.72a12.74 12.74 0 0 0 6.322 1.67h.005c7.068 0 12.8-5.73 12.8-12.8 0-3.42-1.332-6.636-3.75-9.05A12.72 12.72 0 0 0 16.002 3.2Zm0 23.38h-.004a10.6 10.6 0 0 1-5.405-1.48l-.388-.23-3.904 1.023 1.042-3.806-.253-.392a10.6 10.6 0 0 1-1.63-5.64c0-5.86 4.77-10.63 10.632-10.63 2.84 0 5.51 1.106 7.516 3.114a10.56 10.56 0 0 1 3.11 7.52c0 5.86-4.77 10.52-10.716 10.52Zm5.83-7.96c-.32-.16-1.89-.93-2.183-1.04-.293-.107-.506-.16-.72.16-.212.32-.825 1.04-1.012 1.253-.186.213-.373.24-.692.08-.32-.16-1.35-.498-2.572-1.586-.95-.847-1.592-1.893-1.778-2.212-.187-.32-.02-.493.14-.652.144-.143.32-.373.48-.56.16-.186.213-.32.32-.532.106-.213.053-.4-.027-.56-.08-.16-.72-1.73-.985-2.37-.26-.623-.523-.538-.72-.548-.186-.01-.4-.01-.612-.01-.213 0-.56.08-.852.4-.293.32-1.12 1.093-1.12 2.665 0 1.573 1.146 3.092 1.306 3.305.16.213 2.255 3.443 5.464 4.828.763.33 1.36.526 1.824.674.766.244 1.464.21 2.016.127.615-.092 1.892-.773 2.158-1.52.266-.746.266-1.386.186-1.52-.08-.132-.293-.212-.612-.372Z" />
      </svg>
    </a>
  );
}

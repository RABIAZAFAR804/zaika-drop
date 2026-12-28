import { useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import { BRAND_CONFIG } from '../config/brand';
import { ACTIVE_MARKET, formatMoney } from '../config/markets';

interface SupportWidgetProps {
  open: boolean;
  onToggle: (open: boolean) => void;
}

interface SupportMsg {
  id: string;
  sender: 'user' | 'agent';
  text: string;
}

const QUICK_TOPICS = [
  'Where is my order?',
  'Apply promo WELCOME20',
  `Payment via ${ACTIVE_MARKET.paymentMethods.map((m) => m.id).join(' / ')}`,
  'Become a Partner Store',
];

export function SupportWidget({ open, onToggle }: SupportWidgetProps) {
  const [messages, setMessages] = useState<SupportMsg[]>([
    {
      id: 'welcome',
      sender: 'agent',
      text: `Assalam-o-Alaikum! Welcome to ${BRAND_CONFIG.name} Support. How can we help you today?`,
    },
  ]);
  const [draft, setDraft] = useState('');

  const sendMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, sender: 'user', text: trimmed }]);
    setDraft('');

    const lower = trimmed.toLowerCase();
    const reply = lower.includes('order')
      ? 'Open "My Orders" in the top bar to see your live step-by-step delivery status and rider contact.'
      : lower.includes('promo') || lower.includes('welcome')
      ? `Use code WELCOME20 in your cart drawer for flat 20% OFF, or FREEDEL for free delivery on orders above ${formatMoney(ACTIVE_MARKET.freeDeliveryThreshold)}!`
      : lower.includes('raast') || lower.includes('jazz') || lower.includes('pay')
      ? `You can choose ${ACTIVE_MARKET.paymentMethods.map((m) => m.label).join(', ')} right on the checkout step.`
      : lower.includes('partner') || lower.includes('store')
      ? 'Click "Become a Partner Restaurant" in the footer or "Partner" in the top bar to list your store live.'
      : `Thanks for reaching out! Our ${BRAND_CONFIG.defaultCity} support desk is also reachable at ${BRAND_CONFIG.supportPhone}.`;

    window.setTimeout(() => {
      setMessages((prev) => [...prev, { id: `a-${Date.now()}`, sender: 'agent', text: reply }]);
    }, 500);
  };

  return (
    <>
      {/* Floating Support Pill */}
      {!open && (
        <button
          type="button"
          onClick={() => onToggle(true)}
          aria-label="Need Help? Chat with us"
          className="fixed bottom-[76px] right-4 z-30 inline-flex items-center gap-2 rounded-full bg-brand-magenta px-4 py-2.5 text-xs font-bold text-on-brand-magenta shadow-lg transition-all hover:-translate-y-0.5 hover:bg-brand-strong md:bottom-5 md:right-5 sm:text-sm cursor-pointer"
        >
          <MessageCircle className="h-4 w-4 shrink-0" strokeWidth={2.3} />
          <span className="hidden sm:inline">Need Help? Chat with us</span>
          <span className="sm:hidden">Help</span>
        </button>
      )}

      {/* Support Chat Drawer */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${BRAND_CONFIG.name} Support Chat`}
          className="fixed bottom-4 right-4 z-50 flex h-[430px] max-h-[82dvh] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-3xl border border-light-outline-variant bg-light-surface shadow-2xl md:bottom-5 md:right-5"
        >
          <div className="flex items-center justify-between bg-brand-magenta px-4 py-3.5 text-on-brand-magenta">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/20">
                <MessageCircle className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-bold leading-tight">{BRAND_CONFIG.name} Support</p>
                <p className="text-[11px] text-white/85">Typically replies in seconds</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onToggle(false)}
              aria-label="Close support chat"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 hover:bg-white/25 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-3.5 py-3.5">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed sm:text-sm ${
                  m.sender === 'user'
                    ? 'self-end bg-brand-magenta text-on-brand-magenta'
                    : 'self-start bg-light-surface-container text-light-on-surface'
                }`}
              >
                {m.text}
              </div>
            ))}
          </div>

          <div className="border-t border-light-outline-variant p-3">
            <div className="no-scrollbar mb-2 flex items-center gap-1.5 overflow-x-auto">
              {QUICK_TOPICS.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  onClick={() => sendMessage(topic)}
                  className="shrink-0 rounded-full border border-light-outline-variant bg-light-surface-container-low px-2.5 py-1 text-[11px] font-semibold text-light-on-surface hover:border-brand-magenta hover:text-brand-magenta cursor-pointer"
                >
                  {topic}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(draft);
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type your message..."
                className="flex-1 rounded-full border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2 text-xs text-light-on-surface focus:border-brand-magenta focus:outline-none sm:text-sm"
              />
              <button
                type="submit"
                aria-label="Send support message"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-magenta text-on-brand-magenta hover:bg-brand-strong cursor-pointer"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

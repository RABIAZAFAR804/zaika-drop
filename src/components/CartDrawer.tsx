import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Minus,
  Plus,
  Building2,
  Home,
  MapPin,
  ShoppingBag,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { ACTIVE_MARKET } from '../config/markets';
import { t } from '../i18n/strings';
import { PROMO_RULES, SAVED_ADDRESSES, formatPKR } from '../data/seed';
import {
  CartItem,
  CityFilter,
  OrderMode,
  PaymentMethod,
  Restaurant,
} from '../types/app';
import { SafeImage } from './SafeImage';

interface CartDrawerProps {
  open: boolean;
  cart: CartItem[];
  restaurants: Restaurant[];
  orderMode: OrderMode;
  selectedCity: CityFilter;
  promoCode: string;
  onClose: () => void;
  onUpdateQty: (cartItemId: string, delta: number) => void;
  onRemoveItem: (cartItemId: string) => void;
  onClearCart: () => void;
  onPromoChange: (code: string) => void;
  onPlaceOrder: (payload: {
    customerName: string;
    customerPhone: string;
    address: string;
    paymentMethod: PaymentMethod;
    deliveryFee: number;
    discount: number;
    promoCode?: string;
  }) => void;
  onBrowseHome: () => void;
}

/** Payment options come from the active market (Raast/JazzCash only in PK). */
const PAYMENT_METHODS = ACTIVE_MARKET.paymentMethods;

export function CartDrawer({
  open,
  cart,
  restaurants,
  orderMode,
  selectedCity,
  promoCode,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onPromoChange,
  onPlaceOrder,
  onBrowseHome,
}: CartDrawerProps) {
  const [step, setStep] = useState<'cart' | 'checkout'>('cart');
  const [promoInput, setPromoInput] = useState(promoCode);
  const [promoMsg, setPromoMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [selectedAddressId, setSelectedAddressId] = useState<'home' | 'office' | 'custom'>('home');
  const [address, setAddress] = useState(SAVED_ADDRESSES[0].detail);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash on Delivery');
  const [formError, setFormError] = useState<string | null>(null);
  // Card/gateway methods stay disabled until the owner configures Stripe.
  const [stripeConfigured, setStripeConfigured] = useState(false);
  useEffect(() => {
    let active = true;
    void fetch('/api/payments/stripe/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { configured?: boolean } | null) => {
        if (active) setStripeConfigured(Boolean(data?.configured));
      })
      .catch(() => {
        if (active) setStripeConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!open) {
      setStep('cart');
      setFormError(null);
    }
  }, [open]);

  useEffect(() => {
    setPromoInput(promoCode);
    if (promoCode && PROMO_RULES[promoCode]) {
      setPromoMsg({ type: 'success', text: PROMO_RULES[promoCode].description });
    } else if (!promoCode) {
      setPromoMsg(null);
    }
  }, [promoCode]);

  const cartRestaurant = useMemo(() => {
    if (cart.length === 0) return null;
    return restaurants.find((r) => r.id === cart[0].restaurantId) ?? null;
  }, [cart, restaurants]);

  if (!open) return null;

  const subtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const baseDeliveryFee =
    orderMode === 'pickup' || cart.length === 0 ? 0 : cartRestaurant?.deliveryFee ?? 0;

  const rule = promoCode ? PROMO_RULES[promoCode.toUpperCase()] : undefined;
  const qualifies = rule && subtotal >= rule.minOrder;

  let discount = 0;
  if (qualifies && rule.discountType === 'percent') {
    discount = Math.round((subtotal * rule.value) / 100);
  } else if (qualifies && rule.discountType === 'flat') {
    discount = Math.min(rule.value, subtotal);
  }

  const deliveryFee =
    qualifies && rule.discountType === 'free_delivery' ? 0 : baseDeliveryFee;
  const total = Math.max(0, subtotal + deliveryFee - discount);

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      onPromoChange('');
      setPromoMsg({ type: 'error', text: 'Enter a promo code (try WELCOME20).' });
      return;
    }
    const found = PROMO_RULES[code];
    if (!found) {
      setPromoMsg({
        type: 'error',
        text: 'Invalid code. Try WELCOME20 for 20% off or FREEDEL.',
      });
      return;
    }
    if (subtotal < found.minOrder) {
      setPromoMsg({
        type: 'error',
        text: `${code} requires a minimum subtotal of ${formatPKR(found.minOrder)}.`,
      });
      return;
    }
    onPromoChange(code);
    setPromoMsg({ type: 'success', text: found.description });
  };

  const handleSubmitCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = customerName.trim();
    const trimmedPhone = customerPhone.trim();
    const finalAddress =
      orderMode === 'pickup'
        ? `Pickup at ${cartRestaurant?.address ?? cart[0]?.restaurantName ?? 'Store'}`
        : address.trim();

    if (!trimmedName) {
      setFormError('Please enter your full name.');
      return;
    }
    if (trimmedPhone.length < 7) {
      setFormError('Please enter a valid phone number.');
      return;
    }
    if (orderMode === 'delivery' && finalAddress.length < 5) {
      setFormError('Please enter your full delivery address.');
      return;
    }

    setFormError(null);
    onPlaceOrder({
      customerName: trimmedName,
      customerPhone: trimmedPhone,
      address: finalAddress,
      paymentMethod,
      deliveryFee,
      discount,
      promoCode: qualifies ? promoCode : undefined,
    });
  };

  const cityLabel = ACTIVE_MARKET.defaultCity;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart drawer"
      onClick={onClose}
    >
      <aside
        className="flex h-[100dvh] w-full max-w-md flex-col bg-light-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-light-outline-variant px-5 py-4">
          <div className="flex items-center gap-2.5">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('cart')}
                aria-label="Back to cart"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-light-surface-container text-light-on-surface hover:bg-light-surface-container-high cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <div>
              <h2 className="font-headline text-lg font-bold text-light-on-surface">
                {step === 'cart' ? 'Your Cart' : 'Checkout Details'}
              </h2>
              {cart.length > 0 && (
                <p className="text-xs text-light-on-surface-variant">
                  {cartRestaurant?.name ?? cart[0].restaurantName} ·{' '}
                  {orderMode === 'pickup' ? 'Pickup' : `Delivery (${cityLabel})`}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-light-surface-container text-light-on-surface hover:bg-light-surface-container-high cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Empty State */}
        {cart.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <span className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-light-secondary-container text-brand-magenta">
              <ShoppingBag className="h-7 w-7" />
            </span>
            <h3 className="font-headline text-lg font-bold text-light-on-surface">
              Your cart is empty
            </h3>
            <p className="mt-1.5 max-w-xs text-sm text-light-on-surface-variant">
              Discover biryani, burgers, wood-fired pizza, BBQ, or desserts from our open kitchens.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onBrowseHome();
              }}
              className="mt-5 rounded-full bg-brand-magenta px-6 py-2.5 text-sm font-semibold text-on-brand-magenta hover:bg-light-primary cursor-pointer"
            >
              Browse Restaurants
            </button>
          </div>
        ) : step === 'cart' ? (
          <>
            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-4 sm:px-5">
              {/* Items */}
              <div className="flex flex-col divide-y divide-light-outline-variant rounded-2xl border border-light-outline-variant bg-light-surface p-3.5">
                <div className="flex items-center justify-between pb-2.5">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-light-on-surface-variant">
                    <UtensilsCrossed className="h-3.5 w-3.5 text-brand-magenta" />
                    Order Items ({cart.reduce((s, i) => s + i.qty, 0)})
                  </span>
                  <button
                    type="button"
                    onClick={onClearCart}
                    className="text-xs font-semibold text-light-error hover:underline cursor-pointer"
                  >
                    Clear cart
                  </button>
                </div>

                {cart.map((item) => (
                  <div key={item.id} className="flex items-start gap-3 py-3 last:pb-1">
                    <SafeImage
                      src={item.image}
                      alt={item.name}
                      className="h-14 w-14 shrink-0 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <h4 className="truncate text-sm font-semibold text-light-on-surface">
                        {item.name}
                      </h4>
                      <p className="text-xs text-light-on-surface-variant">
                        {item.sizeLabel}
                        {item.addonLabels.length > 0 ? ` · ${item.addonLabels.join(', ')}` : ''}
                      </p>
                      {item.notes && (
                        <p className="mt-0.5 truncate text-xs italic text-light-on-surface-variant">
                          “{item.notes}”
                        </p>
                      )}
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-light-on-surface tabular-nums">
                          {formatPKR(item.unitPrice * item.qty)}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <div className="inline-flex items-center gap-1 rounded-full border border-light-outline-variant px-1 py-0.5">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.id, -1)}
                              aria-label={`Decrease quantity of ${item.name}`}
                              className="inline-flex h-6 w-6 items-center justify-center rounded-full text-light-on-surface hover:bg-light-surface-container cursor-pointer"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="w-5 text-center text-xs font-semibold tabular-nums">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.id, 1)}
                              aria-label={`Increase quantity of ${item.name}`}
                              className="inline-flex h-6 w-6 items-center justify-center rounded-full text-brand-magenta hover:bg-light-secondary-container cursor-pointer"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.id)}
                            aria-label={`Remove ${item.name}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full text-light-on-surface-variant hover:bg-light-error-container hover:text-light-error cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Promo Code */}
              <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-low p-4">
                <div className="mb-2 flex items-center justify-between">
                  <label
                    htmlFor="drawer-promo"
                    className="text-xs font-semibold text-light-on-surface"
                  >
                    Promo Code
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setPromoInput('WELCOME20');
                      onPromoChange('WELCOME20');
                      setPromoMsg({ type: 'success', text: PROMO_RULES.WELCOME20.description });
                    }}
                    className="text-xs font-semibold text-brand-magenta hover:underline cursor-pointer"
                  >
                    Use WELCOME20 (20% OFF)
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    id="drawer-promo"
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Enter WELCOME20"
                    className="flex-1 rounded-full border border-light-outline-variant bg-light-surface px-4 py-2 text-sm uppercase text-light-on-surface placeholder:normal-case placeholder:text-light-on-surface-variant focus:border-brand-magenta focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleApplyPromo}
                    className="shrink-0 rounded-full bg-light-secondary-container px-4 py-2 text-xs font-semibold text-light-on-secondary-container hover:bg-light-surface-container-high cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
                {promoMsg && (
                  <p
                    className={`mt-2 flex items-center gap-1 text-xs font-medium ${
                      promoMsg.type === 'success' ? 'text-light-tertiary' : 'text-light-error'
                    }`}
                  >
                    {promoMsg.type === 'success' && <CheckCircle2 className="h-3.5 w-3.5" />}
                    <span>{promoMsg.text}</span>
                  </p>
                )}
              </div>

              {/* Price Summary */}
              <div className="flex flex-col gap-2 rounded-2xl border border-light-outline-variant bg-light-surface p-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-light-on-surface-variant">{t('subtotal')}</span>
                  <span className="font-mono text-xs font-semibold text-light-on-surface tabular-nums">
                    {formatPKR(subtotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-light-on-surface-variant">
                    {orderMode === 'pickup' ? 'Pickup Fee' : 'Delivery Fee'}
                  </span>
                  <span
                    className={`text-xs font-semibold tabular-nums ${
                      deliveryFee === 0 ? 'text-light-tertiary' : 'font-mono text-light-on-surface'
                    }`}
                  >
                    {deliveryFee === 0 ? 'Free' : formatPKR(deliveryFee)}
                  </span>
                </div>
                {discount > 0 && (
                  <div className="flex items-center justify-between text-light-tertiary">
                    <span>Discount ({promoCode})</span>
                    <span className="font-mono text-xs font-semibold tabular-nums">
                      - {formatPKR(discount)}
                    </span>
                  </div>
                )}
                <div className="mt-1 flex items-center justify-between border-t border-light-outline-variant pt-3">
                  <span className="font-headline text-base font-bold text-light-on-surface">
                    Total
                  </span>
                  <span className="font-headline text-base font-bold text-brand-magenta tabular-nums">
                    {formatPKR(total)}
                  </span>
                </div>
              </div>
            </div>

            <div className="shrink-0 border-t border-light-outline-variant bg-light-surface p-4">
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="flex w-full items-center justify-between rounded-full bg-brand-magenta px-6 py-3.5 text-on-brand-magenta shadow-md transition-colors hover:bg-light-primary cursor-pointer"
              >
                <span className="text-sm font-semibold">{t('proceedToCheckout')}</span>
                <span className="font-mono text-xs font-semibold tabular-nums">
                  {formatPKR(total)}
                </span>
              </button>
            </div>
          </>
        ) : (
          /* Checkout Form */
          <form onSubmit={handleSubmitCheckout} className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-4 sm:px-5">
              <div className="flex flex-col gap-3 rounded-2xl border border-light-outline-variant bg-light-surface p-4">
                <h3 className="text-sm font-semibold text-light-on-surface">{t('contactInformation')}</h3>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="chk-name" className="text-xs font-semibold text-light-on-surface">
                    Full Name
                  </label>
                  <input
                    id="chk-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g., Hassan Raza"
                    className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm text-light-on-surface focus:border-brand-magenta focus:outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="chk-phone" className="text-xs font-semibold text-light-on-surface">
                    Phone Number
                  </label>
                  <input
                    id="chk-phone"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0300-1234567"
                    className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm text-light-on-surface focus:border-brand-magenta focus:outline-none"
                  />
                </div>
                {orderMode === 'delivery' && (
                  <div className="flex flex-col gap-2">
                    <span className="text-xs font-semibold text-light-on-surface">
                      Saved Addresses
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {SAVED_ADDRESSES.map((saved) => {
                        const active = selectedAddressId === saved.id;
                        const AddrIcon =
                          saved.id === 'home' ? Home : saved.id === 'office' ? Building2 : MapPin;
                        return (
                          <button
                            key={saved.id}
                            type="button"
                            onClick={() => {
                              setSelectedAddressId(saved.id);
                              setAddress(saved.id === 'custom' ? '' : saved.detail);
                            }}
                            className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-semibold transition-colors cursor-pointer ${
                              active
                                ? 'border-brand-magenta bg-light-secondary-container text-brand-magenta'
                                : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface-variant hover:text-light-on-surface'
                            }`}
                          >
                            <AddrIcon className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">
                              {saved.id === 'custom' ? 'Custom' : saved.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <label
                      htmlFor="chk-address"
                      className="text-xs font-semibold text-light-on-surface"
                    >
                      {t('deliveryAddress')}
                    </label>
                    <textarea
                      id="chk-address"
                      rows={2}
                      required
                      value={address}
                      onChange={(e) => {
                        setSelectedAddressId('custom');
                        setAddress(e.target.value);
                      }}
                      placeholder={`House #, Street, Area, ${cityLabel}`}
                      className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm text-light-on-surface focus:border-brand-magenta focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-2.5 rounded-2xl border border-light-outline-variant bg-light-surface p-4">
                <h3 className="text-sm font-semibold text-light-on-surface">{t('paymentMethod')}</h3>
                {PAYMENT_METHODS.map((pm) => {
                  const active = paymentMethod === pm.id;
                  const disabled = Boolean(pm.requiresGateway) && !stripeConfigured;
                  return (
                    <label
                      key={pm.id}
                      className={`flex items-start gap-3 rounded-xl border p-3 transition-colors ${
                        disabled
                          ? 'cursor-not-allowed opacity-50 border-light-outline-variant'
                          : active
                            ? 'cursor-pointer border-brand-magenta bg-light-secondary-container/40'
                            : 'cursor-pointer border-light-outline-variant hover:bg-light-surface-container-low'
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment-method"
                        checked={active}
                        disabled={disabled}
                        onChange={() => setPaymentMethod(pm.id)}
                        className="mt-0.5 h-4 w-4 accent-brand-magenta"
                      />
                      <div>
                        <span className="block text-sm font-semibold text-light-on-surface">
                          {pm.label}
                        </span>
                        <span className="block text-xs text-light-on-surface-variant">
                          {disabled ? t('cardNotConfigured') : pm.hint}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-light-outline-variant bg-light-surface-container-low p-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-light-on-surface-variant">{t('itemsSubtotal')}</span>
                  <span className="font-mono text-xs font-semibold tabular-nums">
                    {formatPKR(subtotal)}
                  </span>
                </div>
                {discount > 0 && (
                  <div className="mt-1 flex items-center justify-between text-light-tertiary">
                    <span>Promo ({promoCode})</span>
                    <span className="font-mono text-xs font-semibold tabular-nums">
                      - {formatPKR(discount)}
                    </span>
                  </div>
                )}
                <div className="mt-1 flex items-center justify-between">
                  <span className="text-light-on-surface-variant">{t('deliveryFee')}</span>
                  <span className="font-mono text-xs font-semibold tabular-nums">
                    {deliveryFee === 0 ? 'Free' : formatPKR(deliveryFee)}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-light-outline-variant pt-2.5 font-headline font-bold">
                  <span>{t('payableTotal')}</span>
                  <span className="text-brand-magenta tabular-nums">{formatPKR(total)}</span>
                </div>
              </div>

              {formError && (
                <p className="rounded-xl bg-light-error-container px-3.5 py-2 text-xs font-semibold text-light-error">
                  {formError}
                </p>
              )}
            </div>

            <div className="shrink-0 border-t border-light-outline-variant bg-light-surface p-4">
              <button
                type="submit"
                className="flex w-full items-center justify-between rounded-full bg-brand-magenta px-6 py-3.5 text-on-brand-magenta shadow-md transition-colors hover:bg-light-primary cursor-pointer"
              >
                <span className="text-sm font-semibold">{t('placeOrder')}</span>
                <span className="font-mono text-xs font-semibold tabular-nums">
                  {formatPKR(total)}
                </span>
              </button>
            </div>
          </form>
        )}
      </aside>
    </div>
  );
}

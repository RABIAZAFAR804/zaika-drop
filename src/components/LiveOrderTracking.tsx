import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bike,
  CheckCircle2,
  ChefHat,
  Home,
  MessageSquare,
  Pause,
  Phone,
  Play,
  RotateCcw,
  Send,
  Star,
  X,
} from 'lucide-react';
import { formatPKR } from '../data/seed';
import { t } from '../i18n/strings';
import { ChatMessage, Order, OrderStatus, RiderLocation } from '../types/app';

interface LiveOrderTrackingProps {
  orders: Order[];
  selectedOrderId: string;
  messages: ChatMessage[];
  onSelectOrder: (orderId: string) => void;
  onSendMessage: (orderId: string, text: string) => void;
  onReorder: (order: Order) => void;
  onToggleAutoProgress: (orderId: string) => void;
  onAdvanceOrder: (orderId: string) => void;
  onRateOrder: (orderId: string, riderRating: number, storeRating: number, comment?: string) => void;
  onBack: () => void;
  onExploreHome: () => void;
  authToken?: string | null;
}

const STATUS_BADGE: Record<OrderStatus, { label: string; className: string }> = {
  confirmed: {
    label: 'Order Confirmed',
    className: 'bg-light-secondary-container text-brand-magenta',
  },
  preparing: {
    label: 'Kitchen Preparing',
    className: 'bg-amber-100 text-amber-800',
  },
  picked_up: {
    label: 'Rider Picked Up',
    className: 'bg-light-secondary-container text-brand-magenta',
  },
  delivered: {
    label: 'Delivered',
    className: 'bg-light-tertiary-container text-light-tertiary',
  },
  declined: {
    label: 'Declined',
    className: 'bg-light-error-container text-light-error',
  },
};

const QUICK_REPLIES = [
  'Please ring the doorbell.',
  'I am waiting at the main gate.',
  'Call when you reach nearby.',
];

export function LiveOrderTracking({
  orders,
  selectedOrderId,
  messages,
  onSelectOrder,
  onSendMessage,
  onReorder,
  onToggleAutoProgress,
  onAdvanceOrder,
  onRateOrder,
  onBack,
  onExploreHome,
  authToken,
}: LiveOrderTrackingProps) {
  const [tab, setTab] = useState<'tracking' | 'history'>('tracking');
  const [chatOpen, setChatOpen] = useState(false);
  const [callOpen, setCallOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [riderStars, setRiderStars] = useState(5);
  const [storeStars, setStoreStars] = useState(5);
  const [ratingNote, setRatingNote] = useState('');

  const activeOrder = orders.find((o) => o.id === selectedOrderId) ?? orders[0];
  const [liveLocation, setLiveLocation] = useState<RiderLocation | null>(null);
  const activeOrderId = activeOrder?.id;
  useEffect(() => {
    setLiveLocation(activeOrder?.riderLocation ?? null);
    if (!authToken || !activeOrderId) return;
    let active = true;
    const poll = () => {
      void fetch(`/api/orders/${encodeURIComponent(activeOrderId)}/location`, {
        headers: { Authorization: `Bearer ${authToken}` },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { location?: RiderLocation | null } | null) => {
          if (active && data?.location) setLiveLocation(data.location);
        })
        .catch(() => {
          /* keep last known / simulated fallback */
        });
    };
    poll();
    const timer = window.setInterval(poll, 15000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authToken, activeOrderId]);

  if (!activeOrder) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-6 py-20 text-center">
        <span className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-full bg-light-secondary-container text-brand-magenta">
          <Bike className="h-6 w-6" />
        </span>
        <h1 className="font-headline text-xl font-bold text-light-on-surface">
          {t('noOrdersYet')}
        </h1>
        <p className="mt-1 text-sm text-light-on-surface-variant">
          Place an order from any restaurant to track it live here.
        </p>
        <button
          type="button"
          onClick={onExploreHome}
          className="mt-5 rounded-full bg-brand-magenta px-6 py-2.5 text-sm font-semibold text-on-brand-magenta hover:bg-light-primary cursor-pointer"
        >
          {t('browseRestaurants')}
        </button>
      </div>
    );
  }

  const orderMessages = messages.filter((m) => m.orderId === activeOrder.id);
  const badge = STATUS_BADGE[activeOrder.status];

  const stepIndex =
    activeOrder.status === 'confirmed'
      ? 0
      : activeOrder.status === 'preparing'
      ? 1
      : activeOrder.status === 'picked_up'
      ? 2
      : activeOrder.status === 'delivered'
      ? 3
      : -1;

  const progressPercent =
    stepIndex < 0 ? 0 : stepIndex === 0 ? 12 : stepIndex === 1 ? 42 : stepIndex === 2 ? 75 : 100;

  const steps = [
    {
      title: 'Order Confirmed',
      desc: `Received by ${activeOrder.restaurantName}`,
      icon: CheckCircle2,
    },
    {
      title: 'Kitchen Preparing',
      desc: 'Chefs are freshly cooking and packing your meal',
      icon: ChefHat,
    },
    {
      title: 'Rider Picked Up',
      desc: 'Usman Tariq is heading to your address',
      icon: Bike,
    },
    {
      title: 'Delivered',
      desc: 'Order handed over safely at your doorstep',
      icon: Home,
    },
  ];

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSendMessage(activeOrder.id, trimmed);
    setDraft('');
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 pb-28 pt-5 md:px-6 md:pb-16 md:pt-6">
      {/* Header + Live Tracking / My Orders Tabs */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to home"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-light-outline-variant bg-light-surface text-light-on-surface hover:bg-light-surface-container cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <h1 className="truncate font-headline text-xl font-bold text-light-on-surface md:text-2xl">
              {tab === 'tracking' ? t('liveOrderTracking') : t('myOrders')}
            </h1>
            <p className="truncate text-xs text-light-on-surface-variant">
              {tab === 'tracking'
                ? `Order #${activeOrder.id} · ${activeOrder.restaurantName}`
                : `${orders.length} total orders saved locally`}
            </p>
          </div>
        </div>

        <div
          role="tablist"
          aria-label="Orders views"
          className="inline-flex w-fit items-center rounded-full border border-light-outline-variant bg-light-surface p-1 shadow-xs"
        >
          <button
            role="tab"
            type="button"
            aria-selected={tab === 'tracking'}
            onClick={() => setTab('tracking')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              tab === 'tracking'
                ? 'bg-brand-magenta text-on-brand-magenta'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Live Tracking
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={tab === 'history'}
            onClick={() => setTab('history')}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
              tab === 'history'
                ? 'bg-brand-magenta text-on-brand-magenta'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            My Orders ({orders.length})
          </button>
        </div>
      </div>

      {tab === 'tracking' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          {/* Left: Animated Progress Stepper */}
          <div className="flex flex-col gap-4 lg:col-span-7">
            <section
              className={`flex flex-col gap-4 rounded-2xl p-5 shadow-md ${
                activeOrder.status === 'declined'
                  ? 'bg-light-error text-white'
                  : 'bg-brand-magenta text-on-brand-magenta'
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold opacity-90">
                    {activeOrder.status === 'delivered'
                      ? 'Order Completed'
                      : activeOrder.status === 'declined'
                      ? 'Order Declined'
                      : 'Estimated Arrival'}
                  </span>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-display text-3xl font-extrabold tabular-nums">
                      {activeOrder.status === 'delivered'
                        ? 'Delivered'
                        : activeOrder.status === 'declined'
                        ? 'Declined'
                        : `${activeOrder.etaMinutes} min`}
                    </span>
                    {activeOrder.status !== 'delivered' && activeOrder.status !== 'declined' && (
                      <span className="text-xs opacity-90 tabular-nums">
                        ({activeOrder.etaClock})
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs opacity-95">
                    {activeOrder.address} · {activeOrder.city}
                  </p>
                </div>

                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-light-surface text-brand-magenta shadow-sm">
                  <Bike className="h-7 w-7" strokeWidth={2} />
                </span>
              </div>

              {activeOrder.status !== 'declined' && (
                <div className="flex flex-col gap-2">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/25">
                    <div
                      className="h-full rounded-full bg-white transition-all duration-700 ease-out"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                  {activeOrder.status !== 'delivered' && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                      <button
                        type="button"
                        onClick={() => onToggleAutoProgress(activeOrder.id)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 font-semibold hover:bg-white/30 cursor-pointer"
                      >
                        {activeOrder.autoProgress ? (
                          <>
                            <Pause className="h-3 w-3" />
                            <span>Auto-demo active (5s)</span>
                          </>
                        ) : (
                          <>
                            <Play className="h-3 w-3" />
                            <span>Resume auto-demo</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onAdvanceOrder(activeOrder.id)}
                        className="rounded-full bg-light-surface px-3 py-1 font-semibold text-brand-magenta hover:bg-light-secondary-container cursor-pointer"
                      >
                        Next Step
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Live rider GPS when shared; otherwise clearly simulated */}
            <section className="rounded-2xl border border-light-outline-variant bg-light-surface p-5 shadow-sm">
              {liveLocation ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-headline text-base font-bold text-light-on-surface">
                      {t('liveLocation')}
                    </h2>
                    <p className="mt-0.5 text-xs text-light-on-surface-variant tabular-nums">
                      {liveLocation.lat.toFixed(5)}, {liveLocation.lng.toFixed(5)} ·{' '}
                      {t('lastUpdated')}:{' '}
                      {new Date(liveLocation.updatedAt).toLocaleTimeString()}
                    </p>
                  </div>
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${liveLocation.lat}&mlon=${liveLocation.lng}#map=16/${liveLocation.lat}/${liveLocation.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full bg-brand-magenta px-4 py-2 text-xs font-bold text-on-brand-magenta"
                  >
                    {t('viewOnMap')}
                  </a>
                </div>
              ) : (
                <p className="text-xs font-semibold text-light-on-surface-variant">
                  {t('simulatedTracking')}
                </p>
              )}
            </section>

            {/* 4-Step Animated Stepper */}
            <section className="rounded-2xl border border-light-outline-variant bg-light-surface p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-headline text-lg font-bold text-light-on-surface">
                  {t('orderStatus')}
                </h2>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badge.className}`}>
                  {badge.label}
                </span>
              </div>

              <ol className="flex flex-col gap-4">
                {steps.map((step, idx) => {
                  const Icon = step.icon;
                  const completed = stepIndex > idx || (stepIndex === 3 && idx === 3);
                  const current = stepIndex === idx && stepIndex !== 3;
                  const upcoming = stepIndex < idx;

                  return (
                    <li
                      key={step.title}
                      className={`flex items-start gap-3.5 transition-opacity duration-500 ${
                        upcoming ? 'opacity-45' : 'opacity-100'
                      }`}
                    >
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors duration-500 ${
                          completed
                            ? 'bg-light-tertiary-container text-light-tertiary'
                            : current
                            ? 'bg-brand-magenta text-on-brand-magenta shadow-md ring-4 ring-light-secondary-container'
                            : 'bg-light-surface-container text-light-on-surface-variant'
                        }`}
                      >
                        <Icon className="h-4.5 w-4.5" strokeWidth={2.2} />
                      </span>
                      <div className="flex flex-1 items-start justify-between gap-2 pt-1">
                        <div>
                          <p
                            className={`text-sm font-semibold ${
                              current
                                ? 'text-brand-magenta'
                                : upcoming
                                ? 'text-light-on-surface-variant'
                                : 'text-light-on-surface'
                            }`}
                          >
                            {step.title}
                          </p>
                          <p className="text-xs text-light-on-surface-variant">{step.desc}</p>
                        </div>
                        <span
                          className={`shrink-0 text-xs font-semibold tabular-nums ${
                            completed
                              ? 'text-light-tertiary'
                              : current
                              ? 'text-brand-magenta'
                              : 'text-light-on-surface-variant'
                          }`}
                        >
                          {completed ? 'Done' : current ? 'Live' : 'Pending'}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          </div>

          {/* Right: Rider + Receipt */}
          <div className="flex flex-col gap-4 lg:col-span-5">
            {activeOrder.status !== 'declined' && (
              <section className="flex items-center justify-between gap-3 rounded-2xl border border-light-outline-variant bg-light-surface p-4 shadow-sm">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-light-secondary-container font-headline text-sm font-extrabold text-brand-magenta">
                    UT
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate text-[15px] font-semibold text-light-on-surface">
                      Usman Tariq
                    </h3>
                    <div className="flex items-center gap-1 text-xs">
                      <Star className="h-3.5 w-3.5 fill-warning text-warning" />
                      <span className="font-semibold text-light-on-surface tabular-nums">4.9</span>
                      <span className="text-light-on-surface-variant">· Honda CD-70</span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setChatOpen(true)}
                    aria-label="Chat with rider"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-light-secondary-container text-brand-magenta hover:bg-light-surface-container-high cursor-pointer"
                  >
                    <MessageSquare className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCallOpen(true)}
                    aria-label="Call rider"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand-magenta text-on-brand-magenta hover:bg-light-primary cursor-pointer"
                  >
                    <Phone className="h-4 w-4" />
                  </button>
                </div>
              </section>
            )}

            <section className="flex flex-col gap-3 rounded-2xl border border-light-outline-variant bg-light-surface p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-base font-bold text-light-on-surface">
                  {t('orderReceipt')}
                </h2>
                <span className="rounded-full bg-light-surface-container px-2.5 py-0.5 text-xs font-semibold text-light-on-surface-variant">
                  {activeOrder.paymentMethod}
                </span>
              </div>

              <div className="rounded-xl bg-light-surface-container-low p-3 text-xs text-light-on-surface-variant">
                <p className="font-semibold text-light-on-surface">{activeOrder.customerName}</p>
                <p className="tabular-nums">{activeOrder.customerPhone}</p>
                <p>{activeOrder.address}</p>
              </div>

              <div className="flex flex-col gap-2 border-b border-light-outline-variant pb-3 text-sm">
                {activeOrder.items.map((item, idx) => (
                  <div key={`${item.name}-${idx}`} className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-light-on-surface">
                        {item.qty}x {item.name}
                      </p>
                      {(item.sizeLabel || (item.addonLabels && item.addonLabels.length > 0)) && (
                        <p className="text-xs text-light-on-surface-variant">
                          {[item.sizeLabel, ...(item.addonLabels ?? [])].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 font-mono text-xs font-semibold tabular-nums">
                      {formatPKR(item.lineTotal)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-1 text-xs">
                <div className="flex items-center justify-between text-light-on-surface-variant">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">{formatPKR(activeOrder.subtotal)}</span>
                </div>
                <div className="flex items-center justify-between text-light-on-surface-variant">
                  <span>Delivery Fee</span>
                  <span className="font-mono tabular-nums">
                    {activeOrder.deliveryFee === 0 ? 'Free' : formatPKR(activeOrder.deliveryFee)}
                  </span>
                </div>
                {activeOrder.discount > 0 && (
                  <div className="flex items-center justify-between text-light-tertiary">
                    <span>Promo ({activeOrder.promoCode})</span>
                    <span className="font-mono font-semibold tabular-nums">
                      - {formatPKR(activeOrder.discount)}
                    </span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-light-outline-variant pt-3">
                <span className="text-sm font-semibold text-light-on-surface">Total Paid</span>
                <span className="font-headline text-lg font-bold text-brand-magenta tabular-nums">
                  {formatPKR(activeOrder.total)}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onReorder(activeOrder)}
                className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-full bg-light-secondary-container px-4 py-2.5 text-sm font-semibold text-brand-magenta hover:bg-light-surface-container-high cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reorder These Items</span>
              </button>
            </section>

            {/* Rate Rider & Store */}
            <section className="flex flex-col gap-3 rounded-2xl border border-light-outline-variant bg-light-surface p-5 shadow-sm">
              <h2 className="font-headline text-base font-bold text-light-on-surface">
                {t('rateRiderStore')}
              </h2>

              {activeOrder.riderRating ? (
                <div className="rounded-xl bg-light-tertiary-container p-3.5 text-xs text-light-on-tertiary-container">
                  <p className="font-bold">Thank you for your feedback!</p>
                  <p className="mt-1">
                    Rider: {activeOrder.riderRating} ★ · Store: {activeOrder.storeRating} ★
                  </p>
                  {activeOrder.ratingComment && (
                    <p className="mt-1 italic">“{activeOrder.ratingComment}”</p>
                  )}
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-light-on-surface-variant">
                      Rider (Usman Tariq)
                    </span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={`r-${n}`}
                          type="button"
                          aria-label={`Rate rider ${n} stars`}
                          onClick={() => setRiderStars(n)}
                          className="cursor-pointer p-0.5"
                        >
                          <Star
                            className={`h-4.5 w-4.5 ${
                              n <= riderStars
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-light-outline-variant'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold text-light-on-surface-variant">
                      {activeOrder.restaurantName}
                    </span>
                    <div className="flex shrink-0 items-center gap-1">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={`s-${n}`}
                          type="button"
                          aria-label={`Rate store ${n} stars`}
                          onClick={() => setStoreStars(n)}
                          className="cursor-pointer p-0.5"
                        >
                          <Star
                            className={`h-4.5 w-4.5 ${
                              n <= storeStars
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-light-outline-variant'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <input
                    type="text"
                    value={ratingNote}
                    onChange={(e) => setRatingNote(e.target.value)}
                    placeholder="Add a quick compliment or note..."
                    className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2 text-xs text-light-on-surface focus:border-brand-magenta focus:outline-none"
                  />

                  <button
                    type="button"
                    onClick={() => {
                      onRateOrder(activeOrder.id, riderStars, storeStars, ratingNote.trim() || undefined);
                      setRatingNote('');
                    }}
                    className="w-full rounded-full bg-brand-magenta py-2.5 text-xs font-bold text-on-brand-magenta hover:bg-brand-strong cursor-pointer"
                  >
                    Submit Rating
                  </button>
                </div>
              )}
            </section>
          </div>
        </div>
      ) : (
        /* My Orders History Tab with 1-click Reorder */
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {orders.map((order) => {
            const st = STATUS_BADGE[order.status];
            return (
              <article
                key={order.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-light-outline-variant bg-light-surface p-5 shadow-sm"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-headline text-base font-bold text-light-on-surface">
                        {order.restaurantName}
                      </h3>
                      <p className="text-xs text-light-on-surface-variant tabular-nums">
                        Order #{order.id} · {order.placedAt} · {order.city}
                      </p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${st.className}`}>
                      {st.label}
                    </span>
                  </div>

                  <p className="text-sm text-light-on-surface-variant">
                    {order.items.map((i) => `${i.qty}x ${i.name}`).join(', ')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-light-outline-variant pt-3">
                  <div>
                    <span className="block text-[11px] text-light-on-surface-variant">
                      {order.paymentMethod}
                    </span>
                    <span className="font-mono text-sm font-bold text-light-on-surface tabular-nums">
                      {formatPKR(order.total)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectOrder(order.id);
                        setTab('tracking');
                      }}
                      className="rounded-full bg-light-surface-container px-4 py-2 text-xs font-semibold text-light-on-surface hover:bg-light-surface-container-high cursor-pointer"
                    >
                      Track Order
                    </button>
                    <button
                      type="button"
                      onClick={() => onReorder(order)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-brand-magenta px-4 py-2 text-xs font-semibold text-on-brand-magenta hover:bg-light-primary cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Reorder</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Rider Chat Modal */}
      {chatOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 backdrop-blur-[2px] md:items-center md:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Chat with rider"
        >
          <div className="flex h-[75vh] max-h-[540px] w-full max-w-md flex-col rounded-t-3xl bg-light-surface shadow-2xl md:rounded-2xl">
            <div className="flex items-center justify-between border-b border-light-outline-variant px-5 py-3.5">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-light-secondary-container font-headline text-xs font-extrabold text-brand-magenta">
                  UT
                </div>
                <div>
                  <p className="text-sm font-semibold text-light-on-surface">Usman Tariq</p>
                  <p className="text-xs text-light-on-surface-variant">
                    Order #{activeOrder.id} · Rider
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setChatOpen(false)}
                aria-label="Close chat"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-light-surface-container cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto px-4 py-4">
              {orderMessages.length === 0 ? (
                <p className="my-auto text-center text-xs text-light-on-surface-variant">
                  Send a delivery note to Usman Tariq.
                </p>
              ) : (
                orderMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex max-w-[82%] flex-col rounded-2xl px-3.5 py-2.5 text-sm ${
                      msg.sender === 'customer'
                        ? 'self-end bg-brand-magenta text-on-brand-magenta'
                        : 'self-start bg-light-surface-container text-light-on-surface'
                    }`}
                  >
                    <span>{msg.text}</span>
                    <span
                      className={`mt-1 text-[10px] tabular-nums ${
                        msg.sender === 'customer' ? 'text-white/80' : 'text-light-on-surface-variant'
                      }`}
                    >
                      {msg.time}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="border-t border-light-outline-variant px-4 py-3">
              <div className="no-scrollbar mb-2 flex items-center gap-2 overflow-x-auto">
                {QUICK_REPLIES.map((reply) => (
                  <button
                    key={reply}
                    type="button"
                    onClick={() => onSendMessage(activeOrder.id, reply)}
                    className="shrink-0 rounded-full border border-light-outline-variant bg-light-surface-container-low px-3 py-1 text-xs font-medium text-light-on-surface hover:border-brand-magenta/50 cursor-pointer"
                  >
                    {reply}
                  </button>
                ))}
              </div>
              <form onSubmit={handleSend} className="flex items-center gap-2">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Write a message..."
                  className="flex-1 rounded-full border border-light-outline-variant bg-light-surface-container-low px-4 py-2 text-sm focus:border-brand-magenta focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Send message"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-magenta text-on-brand-magenta hover:bg-light-primary cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Call Modal */}
      {callOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Call rider"
        >
          <div className="w-full max-w-xs rounded-2xl bg-light-surface p-6 text-center shadow-2xl">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-light-secondary-container font-headline text-lg font-extrabold text-brand-magenta">
              UT
            </div>
            <h2 className="font-headline text-lg font-bold text-light-on-surface">Usman Tariq</h2>
            <p className="mt-1 font-mono text-sm font-semibold text-light-on-surface-variant tabular-nums">
              +92 300 412 8890
            </p>
            <div className="mt-5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCallOpen(false)}
                className="flex-1 rounded-full bg-light-surface-container py-2.5 text-sm font-semibold text-light-on-surface cursor-pointer"
              >
                Close
              </button>
              <a
                href="tel:+923004128890"
                onClick={() => setCallOpen(false)}
                className="flex-1 rounded-full bg-brand-magenta py-2.5 text-sm font-semibold text-on-brand-magenta"
              >
                Call Now
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

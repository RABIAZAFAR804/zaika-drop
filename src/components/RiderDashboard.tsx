import { useEffect, useRef, useState } from 'react';
import { Bike, MapPin, Navigation, PackageCheck, Phone } from 'lucide-react';
import { formatPKR } from '../data/seed';
import { t } from '../i18n/strings';
import { Order, OrderStatus, RiderLocation } from '../types/app';

interface RiderDashboardProps {
  orders: Order[];
  authToken: string | null;
  isRider: boolean;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onLocationShared: (orderId: string, location: RiderLocation) => void;
}

/**
 * Rider view: orders admin assigned to this rider, picked-up / delivered
 * actions, and optional live GPS sharing (browser geolocation) for the
 * active order. Location is only sent while the toggle is on.
 */
export function RiderDashboard({
  orders,
  authToken,
  isRider,
  onUpdateOrderStatus,
  onLocationShared,
}: RiderDashboardProps) {
  const [sharingOrderId, setSharingOrderId] = useState<string | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const watchRef = useRef<number | null>(null);

  const stopSharing = () => {
    if (watchRef.current !== null && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(watchRef.current);
    }
    watchRef.current = null;
    setSharingOrderId(null);
  };

  useEffect(() => stopSharing, []);

  const startSharing = (orderId: string) => {
    setLocationError(null);
    if (!('geolocation' in navigator)) {
      setLocationError('Geolocation is not available on this device/browser.');
      return;
    }
    stopSharing();
    setSharingOrderId(orderId);
    watchRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const location: RiderLocation = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          updatedAt: new Date().toISOString(),
        };
        onLocationShared(orderId, location);
        if (authToken) {
          void fetch(`/api/orders/${encodeURIComponent(orderId)}/location`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({
              lat: location.lat,
              lng: location.lng,
              accuracy: location.accuracy,
            }),
          }).catch(() => {
            /* next watch update retries */
          });
        }
      },
      (err) => {
        setLocationError(err.message || 'Location permission denied.');
        stopSharing();
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 }
    );
  };

  if (!isRider) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-6 py-20 text-center">
        <span className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-full bg-light-secondary-container text-brand-magenta">
          <Bike className="h-6 w-6" />
        </span>
        <h1 className="font-headline text-xl font-bold text-light-on-surface">{t('riderPanel')}</h1>
        <p className="mt-1 text-sm text-light-on-surface-variant">
          Rider accounts are created by the admin. Sign in with a rider account to see your
          assigned deliveries.
        </p>
      </div>
    );
  }

  const active = orders.filter((o) => o.status !== 'delivered' && o.status !== 'declined');
  const done = orders.filter((o) => o.status === 'delivered');

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6">
      <h1 className="font-headline text-2xl font-extrabold text-light-on-surface">
        {t('riderPanel')}
      </h1>
      <p className="mt-1 text-sm text-light-on-surface-variant">
        {active.length} {t('activeDeliveries')} · {done.length} {t('delivered')}
      </p>
      {locationError && (
        <p className="mt-3 rounded-xl bg-light-error-container px-4 py-2.5 text-xs font-semibold text-light-error">
          {locationError}
        </p>
      )}

      {orders.length === 0 && (
        <div className="mt-8 rounded-2xl border border-light-outline-variant bg-light-surface p-8 text-center text-sm text-light-on-surface-variant">
          {t('noAssignedOrders')}
        </div>
      )}

      <div className="mt-5 flex flex-col gap-4">
        {orders.map((order) => {
          const sharing = sharingOrderId === order.id;
          return (
            <article
              key={order.id}
              className="rounded-2xl border border-light-outline-variant bg-light-surface p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-headline font-bold text-light-on-surface">
                    #{order.id} · {order.restaurantName}
                  </p>
                  <p className="mt-0.5 text-xs text-light-on-surface-variant">
                    {order.items.map((i) => `${i.qty}x ${i.name}`).join(', ')}
                  </p>
                </div>
                <span className="rounded-full bg-light-secondary-container px-3 py-1 text-xs font-bold text-brand-magenta">
                  {order.status.replace('_', ' ')}
                </span>
              </div>

              <div className="mt-3 space-y-1 text-sm text-light-on-surface-variant">
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 shrink-0" /> {order.address}
                </p>
                <p className="flex items-center gap-1.5">
                  <Phone className="h-4 w-4 shrink-0" /> {order.customerName} ·{' '}
                  {order.customerPhone}
                </p>
                <p>
                  {t('total')}:{' '}
                  <span className="font-semibold text-light-on-surface">
                    {formatPKR(order.total)}
                  </span>{' '}
                  · {order.paymentMethod}
                  {order.paymentStatus ? ` (${order.paymentStatus})` : ''}
                </p>
                {order.riderLocation && (
                  <p className="text-xs">
                    {t('liveLocation')}: {order.riderLocation.lat.toFixed(5)},{' '}
                    {order.riderLocation.lng.toFixed(5)} ·{' '}
                    {new Date(order.riderLocation.updatedAt).toLocaleTimeString()}
                  </p>
                )}
              </div>

              {order.status !== 'delivered' && order.status !== 'declined' && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {order.status !== 'picked_up' && (
                    <button
                      type="button"
                      onClick={() => onUpdateOrderStatus(order.id, 'picked_up')}
                      className="inline-flex items-center gap-1.5 rounded-full bg-brand-magenta px-4 py-2 text-xs font-bold text-on-brand-magenta cursor-pointer"
                    >
                      <PackageCheck className="h-4 w-4" /> {t('markPickedUp')}
                    </button>
                  )}
                  {order.status === 'picked_up' && (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateOrderStatus(order.id, 'delivered');
                        if (sharing) stopSharing();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-brand-magenta px-4 py-2 text-xs font-bold text-on-brand-magenta cursor-pointer"
                    >
                      <PackageCheck className="h-4 w-4" /> {t('markDelivered')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => (sharing ? stopSharing() : startSharing(order.id))}
                    aria-pressed={sharing}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold cursor-pointer ${
                      sharing
                        ? 'border-brand-magenta bg-light-secondary-container text-brand-magenta'
                        : 'border-light-outline-variant text-light-on-surface'
                    }`}
                  >
                    <Navigation className="h-4 w-4" />
                    {sharing ? t('stopSharingLocation') : t('shareLiveLocation')}
                  </button>
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}

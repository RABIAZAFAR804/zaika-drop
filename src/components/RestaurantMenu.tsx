import { useMemo, useState } from 'react';
import { ArrowLeft, Heart, MapPin, Plus, Share2, Star } from 'lucide-react';
import { formatPKR } from '../data/seed';
import { MenuItem, OrderMode, Restaurant } from '../types/app';
import { SafeImage } from './SafeImage';

interface RestaurantMenuProps {
  restaurant: Restaurant;
  isFavorite: boolean;
  orderMode: OrderMode;
  onBack: () => void;
  onToggleFavorite: (restaurantId: string) => void;
  onShare: (restaurant: Restaurant) => void;
  onSelectDish: (item: MenuItem) => void;
}

export function RestaurantMenu({
  restaurant,
  isFavorite,
  orderMode,
  onBack,
  onToggleFavorite,
  onShare,
  onSelectDish,
}: RestaurantMenuProps) {
  const categories = useMemo(() => {
    const unique = Array.from(new Set(restaurant.items.map((item) => item.category)));
    return ['All', ...unique];
  }, [restaurant.items]);

  const [activeCategory, setActiveCategory] = useState('All');

  const visibleItems =
    activeCategory === 'All'
      ? restaurant.items
      : restaurant.items.filter((item) => item.category === activeCategory);

  return (
    <div className="flex flex-1 flex-col pb-28 md:pb-16">
      {/* Cover Hero */}
      <div className="relative h-56 w-full bg-light-surface-container md:mx-auto md:mt-5 md:h-72 md:max-w-6xl md:overflow-hidden md:rounded-2xl">
        <SafeImage
          src={restaurant.coverImage}
          alt={restaurant.name}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-black/25" />

        <div className="absolute left-0 right-0 top-0 z-10 flex items-center justify-between p-4">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to discovery"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-light-surface text-light-on-surface shadow-sm hover:bg-light-surface-container cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleFavorite(restaurant.id)}
              aria-label={isFavorite ? 'Remove from favorites' : 'Favorite restaurant'}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-light-surface text-light-on-surface shadow-sm hover:text-brand-magenta cursor-pointer"
            >
              <Heart
                className={`h-4 w-4 ${isFavorite ? 'fill-brand-magenta text-brand-magenta' : ''}`}
              />
            </button>
            <button
              type="button"
              onClick={() => onShare(restaurant)}
              aria-label="Share restaurant"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-light-surface text-light-on-surface shadow-sm hover:text-brand-magenta cursor-pointer"
            >
              <Share2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Info Card */}
      <section className="relative z-20 mx-auto -mt-6 w-full max-w-6xl px-4 md:px-6">
        <article className="flex flex-col gap-3 rounded-2xl border border-light-outline-variant bg-light-surface p-4 shadow-md md:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="font-headline text-xl font-bold text-light-on-surface md:text-2xl">
                {restaurant.name}
              </h1>
              <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-light-on-surface-variant md:text-sm">
                <span>{restaurant.cuisineLabel}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-brand-magenta" />
                  {restaurant.address} ({restaurant.city})
                </span>
              </p>
            </div>
            <div className="inline-flex shrink-0 items-center gap-1 rounded-full bg-light-secondary-container px-2.5 py-1">
              <Star className="h-3.5 w-3.5 fill-warning text-warning" />
              <span className="text-xs font-semibold text-light-on-secondary-container tabular-nums">
                {restaurant.rating.toFixed(1)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-light-outline-variant pt-3 sm:grid-cols-3">
            <div className="flex flex-col">
              <span className="text-xs text-light-on-surface-variant">Opening Hours</span>
              <span className="mt-0.5 text-xs font-semibold text-light-on-surface tabular-nums md:text-sm">
                {restaurant.openingHours}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-xs text-light-on-surface-variant">Min. Order</span>
              <span className="mt-0.5 text-xs font-semibold text-light-on-surface tabular-nums md:text-sm">
                {formatPKR(restaurant.minOrder)}
              </span>
            </div>
            <div className="col-span-2 flex flex-col sm:col-span-1">
              <span className="text-xs text-light-on-surface-variant">
                {orderMode === 'pickup' ? 'Pickup' : 'Delivery'}
              </span>
              <span className="mt-0.5 text-xs font-semibold text-light-tertiary tabular-nums md:text-sm">
                {orderMode === 'pickup'
                  ? `Free (${Math.max(10, restaurant.deliveryMinutes - 10)} min)`
                  : restaurant.deliveryFee === 0
                  ? `Free (${restaurant.deliveryMinutes} min)`
                  : `${formatPKR(restaurant.deliveryFee)} (${restaurant.deliveryMinutes} min)`}
              </span>
            </div>
          </div>
        </article>
      </section>

      {/* Category Tabs */}
      <div className="sticky top-16 z-20 mt-4 border-b border-light-outline-variant bg-light-surface">
        <div className="mx-auto max-w-6xl px-4 md:px-6">
          <div
            role="tablist"
            aria-label="Menu categories"
            className="no-scrollbar flex items-center gap-6 overflow-x-auto pt-2"
          >
            {categories.map((cat) => {
              const selected = cat === activeCategory;
              return (
                <button
                  key={cat}
                  role="tab"
                  type="button"
                  aria-selected={selected}
                  onClick={() => setActiveCategory(cat)}
                  className={`shrink-0 whitespace-nowrap border-b-2 pb-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                    selected
                      ? 'border-brand-magenta text-brand-magenta'
                      : 'border-transparent text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Dish Cards */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 pt-5 md:px-6">
        {activeCategory === 'All' && restaurant.items.some((i) => i.category === 'Popular') && (
          <section className="flex flex-col gap-3">
            <h2 className="font-headline text-lg font-extrabold text-light-on-surface">
              Popular / Best Sellers
            </h2>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
              {restaurant.items
                .filter((i) => i.category === 'Popular')
                .map((dish) => (
                  <article
                    key={`pop-${dish.id}`}
                    onClick={() => onSelectDish(dish)}
                    className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-brand-magenta/25 bg-light-surface p-3.5 shadow-sm transition-shadow hover:shadow-md"
                  >
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      {dish.badge && (
                        <span className="inline-block w-fit rounded-full bg-light-secondary-container px-2.5 py-0.5 text-xs font-semibold text-brand-magenta">
                          {dish.badge}
                        </span>
                      )}
                      <h3 className="text-[15px] font-bold leading-snug text-light-on-surface">
                        {dish.name}
                      </h3>
                      <p className="line-clamp-2 text-xs leading-relaxed text-light-on-surface-variant">
                        {dish.description}
                      </p>
                      <div className="flex items-center gap-2 pt-1">
                        <span className="font-mono text-[13px] font-bold text-light-on-surface tabular-nums">
                          {formatPKR(dish.price)}
                        </span>
                        {dish.originalPrice && (
                          <span className="font-mono text-xs text-light-on-surface-variant line-through tabular-nums">
                            {formatPKR(dish.originalPrice)}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="relative shrink-0">
                      <SafeImage
                        src={dish.image}
                        alt={dish.name}
                        className="h-24 w-24 rounded-xl bg-light-surface-container object-cover md:h-28 md:w-28"
                      />
                      <button
                        type="button"
                        aria-label={`Customize and add ${dish.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectDish(dish);
                        }}
                        className="absolute -bottom-1.5 -right-1.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-brand-magenta text-on-brand-magenta shadow-md hover:bg-brand-strong cursor-pointer"
                      >
                        <Plus className="h-4 w-4" strokeWidth={2.6} />
                      </button>
                    </div>
                  </article>
                ))}
            </div>
          </section>
        )}

        <section className="flex flex-col gap-3">
          <h2 className="font-headline text-lg font-bold text-light-on-surface">
            {activeCategory === 'All' ? 'Full Menu' : activeCategory} ({visibleItems.length})
          </h2>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
            {visibleItems.map((dish) => (
              <article
                key={dish.id}
                onClick={() => onSelectDish(dish)}
                className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-light-outline-variant bg-light-surface p-3.5 shadow-sm transition-shadow hover:shadow-md"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  {dish.badge && (
                    <span className="inline-block w-fit rounded-full bg-light-secondary-container px-2.5 py-0.5 text-xs font-semibold text-brand-magenta">
                      {dish.badge}
                    </span>
                  )}
                  <h3 className="text-[15px] font-semibold leading-snug text-light-on-surface">
                    {dish.name}
                  </h3>
                  <p className="line-clamp-2 text-xs leading-relaxed text-light-on-surface-variant">
                    {dish.description}
                  </p>
                  <div className="flex items-center gap-2 pt-1">
                    <span className="font-mono text-[13px] font-semibold text-light-on-surface tabular-nums">
                      {formatPKR(dish.price)}
                    </span>
                    {dish.originalPrice && (
                      <span className="font-mono text-xs text-light-on-surface-variant line-through tabular-nums">
                        {formatPKR(dish.originalPrice)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="relative shrink-0">
                  <SafeImage
                    src={dish.image}
                    alt={dish.name}
                    className="h-24 w-24 rounded-xl bg-light-surface-container object-cover md:h-28 md:w-28"
                  />
                  <button
                    type="button"
                    aria-label={`Customize and add ${dish.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectDish(dish);
                    }}
                    className="absolute -bottom-1.5 -right-1.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-brand-magenta text-on-brand-magenta shadow-md hover:bg-brand-strong cursor-pointer"
                  >
                    <Plus className="h-4 w-4" strokeWidth={2.6} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

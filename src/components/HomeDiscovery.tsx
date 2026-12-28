import { useMemo } from 'react';
import {
  Apple,
  ArrowLeft,
  ArrowRight,
  Bike,
  CakeSlice,
  Clock,
  Coffee,
  Flame,
  Headphones,
  LayoutGrid,
  MapPin,
  Moon,
  Pill,
  Pizza,
  Plus,
  Sandwich,
  Search,
  ShieldCheck,
  ShoppingBasket,
  Star,
  Store,
  Sun,
  Tag,
  Utensils,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { BRAND_CONFIG } from '../config/brand';
import { t } from '../i18n/strings';
import { ACTIVE_MARKET } from '../config/markets';
import { CUISINES, FLASH_DEALS, MEAL_TIMES, PROMO_BANNERS, formatPKR } from '../data/seed';
import {
  CityFilter,
  CuisineId,
  FlashDeal,
  MealTimeId,
  MenuItem,
  OrderMode,
  Restaurant,
} from '../types/app';
import { SafeImage } from './SafeImage';

interface HomeDiscoveryProps {
  restaurants: Restaurant[];
  selectedCity: CityFilter;
  orderMode: OrderMode;
  selectedCuisine: CuisineId;
  selectedMealTime: MealTimeId;
  searchQuery: string;
  appliedPromoCode: string;
  isAdmin: boolean;
  onCityChange: (city: CityFilter) => void;
  onOrderModeChange: (mode: OrderMode) => void;
  onCuisineChange: (cuisine: CuisineId) => void;
  onMealTimeChange: (mealTime: MealTimeId) => void;
  onSearchChange: (q: string) => void;
  onSelectRestaurant: (restaurantId: string) => void;
  onQuickCustomize: (restaurant: Restaurant, dish: MenuItem) => void;
  onQuickAddDeal: (deal: FlashDeal) => void;
  onApplyPromoBanner: (code: string) => void;
  onOpenPartner: () => void;
  onOpenAdmin: () => void;
  onOpenSupport: () => void;
}

const CUISINE_ICONS: Record<CuisineId, typeof Sandwich> = {
  all: LayoutGrid,
  biryani_desi: Utensils,
  fast_food: Sandwich,
  pizza: Pizza,
  grocery: ShoppingBasket,
  fresh_produce: Apple,
  sweets_bakery: CakeSlice,
  medicines: Pill,
};

const MEAL_ICONS: Record<MealTimeId, typeof Sun> = {
  all: UtensilsCrossed,
  breakfast: Sun,
  lunch: Utensils,
  chai_snacks: Coffee,
  midnight: Moon,
};

export function HomeDiscovery({
  restaurants,
  selectedCity,
  orderMode,
  selectedCuisine,
  selectedMealTime,
  searchQuery,
  appliedPromoCode,
  isAdmin,
  onCityChange,
  onOrderModeChange,
  onCuisineChange,
  onMealTimeChange,
  onSearchChange,
  onSelectRestaurant,
  onQuickCustomize,
  onQuickAddDeal,
  onApplyPromoBanner,
  onOpenPartner,
  onOpenAdmin,
  onOpenSupport,
}: HomeDiscoveryProps) {
  const isAll = selectedCuisine === 'all';
  const activeCategoryMeta = CUISINES.find((c) => c.id === selectedCuisine) ?? CUISINES[0];
  const ActiveCategoryIcon = CUISINE_ICONS[selectedCuisine];

  const results = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return restaurants
      .map((r) => {
        const matchesCity = r.city === ACTIVE_MARKET.defaultCity;
        const matchesCuisine = selectedCuisine === 'all' || r.cuisines.includes(selectedCuisine);
        const matchesMealTime =
          selectedMealTime === 'all' ||
          !r.mealTimes ||
          r.mealTimes.includes(selectedMealTime) ||
          r.items.some((i) => i.mealTimes?.includes(selectedMealTime));

        const matchingDishes = query
          ? r.items.filter(
              (item) =>
                item.name.toLowerCase().includes(query) ||
                item.description.toLowerCase().includes(query) ||
                item.category.toLowerCase().includes(query)
            )
          : [];
        const matchesRestaurantText =
          !query ||
          r.name.toLowerCase().includes(query) ||
          r.cuisineLabel.toLowerCase().includes(query) ||
          r.city.toLowerCase().includes(query);

        const isVisible =
          matchesCity &&
          matchesCuisine &&
          matchesMealTime &&
          (matchesRestaurantText || matchingDishes.length > 0);
        return { restaurant: r, matchingDishes, isVisible };
      })
      .filter((entry) => entry.isVisible);
  }, [restaurants, selectedCity, selectedCuisine, selectedMealTime, searchQuery]);

  // All official items strictly belonging to the selected category
  const categoryDishes = useMemo(() => {
    if (selectedCuisine === 'all') return [];
    const query = searchQuery.trim().toLowerCase();
    const list: { restaurant: Restaurant; item: MenuItem }[] = [];

    restaurants
      .filter((r) => r.city === ACTIVE_MARKET.defaultCity && r.cuisines.includes(selectedCuisine))
      .forEach((restaurant) => {
        restaurant.items.forEach((item) => {
          const mealOk =
            selectedMealTime === 'all' ||
            !item.mealTimes ||
            item.mealTimes.includes(selectedMealTime);
          const textOk =
            !query ||
            item.name.toLowerCase().includes(query) ||
            item.description.toLowerCase().includes(query) ||
            restaurant.name.toLowerCase().includes(query);
          if (mealOk && textOk) {
            list.push({ restaurant, item });
          }
        });
      });

    return list;
  }, [restaurants, selectedCuisine, selectedMealTime, searchQuery]);

  // Strict flash deal filtering: never leak unrelated categories
  const visibleDeals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const restaurantById = new Map(restaurants.map((r) => [r.id, r]));

    return FLASH_DEALS.filter((deal) => {
      const rest = restaurantById.get(deal.restaurantId);
      const cuisineOk =
        selectedCuisine === 'all' || Boolean(rest && rest.cuisines.includes(selectedCuisine));
      const mealOk = selectedMealTime === 'all' || deal.mealTimes.includes(selectedMealTime);
      const textOk =
        !q ||
        deal.title.toLowerCase().includes(q) ||
        deal.restaurantName.toLowerCase().includes(q) ||
        deal.subtitle.toLowerCase().includes(q);
      return cuisineOk && mealOk && textOk;
    });
  }, [restaurants, selectedCuisine, selectedMealTime, searchQuery]);

  const totalDishesCount = useMemo(
    () => restaurants.reduce((sum, r) => sum + r.items.length, 0),
    [restaurants]
  );

  const scrollToRegisteredStores = () => {
    const el = document.getElementById('registered-stores');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 pb-10 pt-5 md:gap-8 md:px-6 md:pt-6">
      {/* Unified Hero Search & Location Bar */}
      <section className="animate-fade-up flex flex-col gap-3 rounded-3xl border border-light-outline-variant bg-light-surface p-3 shadow-sm sm:p-4 lg:flex-row lg:items-center lg:gap-3 lg:rounded-full lg:px-3.5 lg:py-2.5">
        <div className="flex items-center gap-2 lg:shrink-0">
          <div className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-light-outline-variant bg-light-surface-container-low px-4 text-sm font-semibold text-light-on-surface">
            <MapPin className="h-4 w-4 text-brand-magenta" strokeWidth={2.3} />
            <span>{ACTIVE_MARKET.defaultCity}</span>
          </div>

          <div
            role="group"
            aria-label="Order mode"
            className="inline-flex shrink-0 items-center rounded-full border border-light-outline-variant bg-light-surface-container p-1"
          >
            <button
              type="button"
              onClick={() => onOrderModeChange('delivery')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer sm:px-3.5 ${
                orderMode === 'delivery'
                  ? 'bg-brand-magenta text-on-brand-magenta shadow-xs'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              <Bike className="h-3.5 w-3.5" />
              <span>{t('delivery')}</span>
            </button>
            <button
              type="button"
              onClick={() => onOrderModeChange('pickup')}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer sm:px-3.5 ${
                orderMode === 'pickup'
                  ? 'bg-brand-magenta text-on-brand-magenta shadow-xs'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              <Store className="h-3.5 w-3.5" />
              <span>{t('pickup')}</span>
            </button>
          </div>
        </div>

        <span className="hidden h-7 w-px bg-light-outline-variant lg:block" aria-hidden="true" />

        <form
          role="search"
          onSubmit={(e) => e.preventDefault()}
          className="flex flex-1 items-center gap-2.5 rounded-full border border-light-outline-variant bg-light-surface-container-low px-4 py-2.5 transition-colors focus-within:border-brand-magenta focus-within:bg-light-surface lg:border-transparent lg:bg-transparent lg:focus-within:border-transparent"
        >
          <Search className="h-4 w-4 shrink-0 text-light-on-surface-variant" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label="Search restaurants, biryani, groceries, or medicines"
            placeholder={
              isAll
                ? 'Search restaurants, biryani, groceries, or medicines...'
                : `Search inside ${activeCategoryMeta.label}...`
            }
            className="w-full bg-transparent text-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </form>
      </section>

      {/* 2-Column Promotional Banners (shown only on All home view) */}
      {isAll && (
        <section aria-label="Promotions" className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {PROMO_BANNERS.map((banner) => {
            const isApplied = appliedPromoCode === banner.code;
            const BannerIcon = banner.icon === 'offer' ? Tag : Bike;
            return (
              <button
                key={banner.id}
                type="button"
                onClick={() => onApplyPromoBanner(banner.code)}
                className={`group relative flex items-center justify-between gap-4 overflow-hidden rounded-2xl p-5 text-left text-on-brand-magenta shadow-sm transition-transform hover:-translate-y-0.5 sm:p-6 cursor-pointer ${
                  banner.variant === 'forest'
                    ? 'bg-gradient-to-br from-brand-magenta to-brand-strong'
                    : 'bg-gradient-to-br from-brand-strong to-brand-deep'
                }`}
              >
                <div className="relative z-10 flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-block w-fit rounded-full bg-white/95 px-2.5 py-0.5 font-mono text-[11px] font-bold tracking-wider text-brand-magenta">
                      {banner.badge}
                    </span>
                    {isApplied && (
                      <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold">
                        Applied in Cart
                      </span>
                    )}
                  </div>
                  <h2 className="font-headline text-xl font-extrabold leading-snug text-balance sm:text-2xl">
                    {banner.title}
                  </h2>
                  <p className="text-xs font-medium text-white/90 sm:text-sm">{banner.subtitle}</p>
                </div>

                <span className="relative z-10 flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/15 backdrop-blur-xs transition-transform group-hover:scale-105">
                  <BannerIcon className="h-7 w-7 text-white" strokeWidth={1.9} />
                </span>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-10 -right-10 h-36 w-36 rounded-full bg-white/10"
                />
              </button>
            );
          })}
        </section>
      )}

      {/* Interactive Category Pills */}
      <section aria-label="Categories">
        <div className="no-scrollbar flex items-center gap-2.5 overflow-x-auto pb-1">
          {CUISINES.map((c) => {
            const Icon = CUISINE_ICONS[c.id];
            const active = selectedCuisine === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onCuisineChange(active && c.id !== 'all' ? 'all' : c.id)}
                className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2.5 text-xs font-semibold transition-all cursor-pointer sm:text-sm ${
                  active
                    ? 'border-brand-magenta bg-brand-magenta text-on-brand-magenta shadow-sm'
                    : 'border-light-outline-variant bg-light-surface text-light-on-surface hover:border-brand-magenta/50 hover:bg-light-secondary-container/60'
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${active ? 'text-on-brand-magenta' : c.tint}`}
                  strokeWidth={2.2}
                />
                <span>{c.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Focused Category Banner when a specific category is selected */}
      {!isAll && (
        <section className="flex flex-col justify-between gap-3 rounded-2xl border border-light-outline-variant bg-light-surface p-4 shadow-sm sm:flex-row sm:items-center sm:p-5">
          <div className="flex items-center gap-3.5">
            <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-light-secondary-container text-brand-magenta">
              <ActiveCategoryIcon className="h-6 w-6" strokeWidth={2.2} />
            </span>
            <div>
              <h1 className="font-headline text-xl font-extrabold text-light-on-surface md:text-2xl">
                {activeCategoryMeta.label}
              </h1>
              <p className="text-xs font-medium text-light-on-surface-variant sm:text-sm">
                Showing only {activeCategoryMeta.label} in {ACTIVE_MARKET.defaultCity} ·{' '}
                <span className="font-semibold text-brand-magenta tabular-nums">
                  {categoryDishes.length} official items
                </span>{' '}
                across {results.length} {results.length === 1 ? 'store' : 'stores'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onCuisineChange('all');
              onMealTimeChange('all');
              onSearchChange('');
            }}
            className="inline-flex w-fit items-center gap-1.5 rounded-full border border-light-outline-variant bg-light-surface-container-low px-4 py-2 text-xs font-semibold text-light-on-surface transition-colors hover:border-brand-magenta hover:text-brand-magenta cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t('viewAllCategories')}</span>
          </button>
        </section>
      )}

      {/* Section A: Hot Deals & Flash Offers (Strictly filtered when category selected) */}
      {visibleDeals.length > 0 && (
        <section
          id="hot-deals"
          aria-label="Hot Deals and Flash Offers"
          className="scroll-mt-20 space-y-3.5"
        >
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-magenta">
                <Flame className="h-3.5 w-3.5 text-amber-500" />
                <span>{isAll ? 'Limited-Time Combos' : `${activeCategoryMeta.label} Deals`}</span>
              </div>
              <h2 className="font-headline text-xl font-extrabold text-light-on-surface md:text-2xl">
                {t('hotDealsFlash')}
              </h2>
            </div>
            <span className="hidden text-xs font-medium text-light-on-surface-variant sm:inline">
              Swipe for more deals →
            </span>
          </div>

          <div className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2">
            {visibleDeals.map((deal) => (
              <article
                key={deal.id}
                className="group flex w-[265px] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-light-outline-variant bg-light-surface shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md sm:w-[280px]"
              >
                <button
                  type="button"
                  onClick={() => onSelectRestaurant(deal.restaurantId)}
                  className="relative h-36 w-full overflow-hidden bg-light-surface-container text-left cursor-pointer"
                >
                  <SafeImage
                    src={deal.image}
                    alt={deal.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <span className="absolute left-2.5 top-2.5 rounded-full bg-red-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm">
                    {deal.discountBadge}
                  </span>
                </button>

                <div className="flex flex-1 flex-col gap-1 p-3.5">
                  <p className="truncate text-[11px] font-semibold text-brand-magenta">
                    {deal.restaurantName}
                  </p>
                  <h3 className="truncate text-sm font-bold text-light-on-surface">{deal.title}</h3>
                  <p className="truncate text-xs text-light-on-surface-variant">{deal.subtitle}</p>

                  <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                    <div className="flex flex-col leading-tight">
                      <span className="font-mono text-[11px] text-light-on-surface-variant line-through tabular-nums">
                        {formatPKR(deal.originalPrice)}
                      </span>
                      <span className="font-mono text-sm font-extrabold text-light-on-surface tabular-nums">
                        {formatPKR(deal.dealPrice)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onQuickAddDeal(deal)}
                      className="inline-flex items-center gap-1 rounded-full bg-brand-magenta px-3.5 py-1.5 text-xs font-bold text-on-brand-magenta shadow-xs transition-colors hover:bg-brand-strong cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={2.6} />
                      <span>Add</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Official Category Dishes / Items Grid (ONLY shown when a specific category is selected) */}
      {!isAll && (
        <section aria-label={`${activeCategoryMeta.label} official dishes`} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-headline text-xl font-extrabold text-light-on-surface md:text-2xl">
              Official {activeCategoryMeta.label} Menu ({categoryDishes.length})
            </h2>
            <span className="rounded-full bg-light-secondary-container px-3 py-1 text-xs font-bold text-brand-magenta">
              Tap any item to customize &amp; add
            </span>
          </div>

          {categoryDishes.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-light-outline-variant bg-light-surface px-6 py-12 text-center shadow-sm">
              <Search className="mb-3 h-7 w-7 text-light-on-surface-variant/60" />
              <p className="text-sm font-bold text-light-on-surface">
                No {activeCategoryMeta.label} items matched your filter
              </p>
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  onMealTimeChange('all');
                }}
                className="mt-3 rounded-full bg-brand-magenta px-4 py-2 text-xs font-semibold text-on-brand-magenta cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {categoryDishes.map(({ restaurant, item }) => (
                <article
                  key={`${restaurant.id}-${item.id}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-light-outline-variant bg-light-surface shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
                >
                  <button
                    type="button"
                    onClick={() => onQuickCustomize(restaurant, item)}
                    className="relative h-40 w-full overflow-hidden bg-light-surface-container text-left cursor-pointer"
                  >
                    <SafeImage
                      src={item.image}
                      alt={item.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    {item.badge && (
                      <span className="absolute left-2.5 top-2.5 rounded-full bg-brand-magenta px-2.5 py-0.5 text-[10px] font-bold text-on-brand-magenta shadow-sm">
                        {item.badge}
                      </span>
                    )}
                    <span className="absolute bottom-2 right-2 rounded-full bg-light-surface/90 px-2.5 py-0.5 text-[10px] font-semibold text-light-on-surface shadow-xs backdrop-blur-xs">
                      {item.category}
                    </span>
                  </button>

                  <div className="flex flex-1 flex-col gap-1 p-3.5">
                    <p className="truncate text-[11px] font-semibold text-brand-magenta">
                      {restaurant.name}
                    </p>
                    <h3 className="line-clamp-1 text-sm font-bold text-light-on-surface">
                      {item.name}
                    </h3>
                    <p className="line-clamp-2 text-xs text-light-on-surface-variant">
                      {item.description}
                    </p>

                    <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                      <div className="flex flex-col leading-tight">
                        {item.originalPrice && (
                          <span className="font-mono text-[11px] text-light-on-surface-variant line-through tabular-nums">
                            {formatPKR(item.originalPrice)}
                          </span>
                        )}
                        <span className="font-mono text-sm font-extrabold text-light-on-surface tabular-nums">
                          {formatPKR(item.price)}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onQuickCustomize(restaurant, item)}
                        className="inline-flex items-center gap-1 rounded-full bg-brand-magenta px-3.5 py-1.5 text-xs font-bold text-on-brand-magenta shadow-xs transition-colors hover:bg-brand-strong cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" strokeWidth={2.6} />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Section C: Meal-Time Cravings Filter (All home view) */}
      {isAll && (
        <section aria-label="Meal-Time Cravings" className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-headline text-lg font-extrabold text-light-on-surface md:text-xl">
              {t('mealTimeCravings')}
            </h2>
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
              {MEAL_TIMES.map((meal) => {
                const Icon = MEAL_ICONS[meal.id];
                const active = selectedMealTime === meal.id;
                return (
                  <button
                    key={meal.id}
                    type="button"
                    onClick={() => onMealTimeChange(meal.id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'border-brand-magenta bg-light-secondary-container text-brand-magenta'
                        : 'border-light-outline-variant bg-light-surface text-light-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{meal.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Section B: Popular Restaurants & Stores */}
      <section
        id="registered-stores"
        aria-label="Popular Restaurants and Stores"
        className="scroll-mt-20 flex flex-col gap-4"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-headline text-xl font-extrabold text-light-on-surface md:text-2xl">
            {isAll
              ? `${t('popularStoresIn')} ${ACTIVE_MARKET.defaultCity}`
              : `${activeCategoryMeta.label} Stores in ${ACTIVE_MARKET.defaultCity}`}
          </h2>
          <span className="shrink-0 rounded-full bg-light-secondary-container px-3 py-1 text-xs font-bold text-brand-magenta tabular-nums">
            {results.length} {results.length === 1 ? 'store' : 'stores'} open
          </span>
        </div>

        {results.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-light-outline-variant bg-light-surface px-6 py-14 text-center shadow-sm">
            <Search className="mb-3 h-8 w-8 text-light-on-surface-variant/60" />
            <h3 className="font-headline text-base font-bold text-light-on-surface">
              No restaurants or stores matched
            </h3>
            <p className="mt-1 text-sm text-light-on-surface-variant">
              Try another keyword, category, or meal time in {ACTIVE_MARKET.defaultCity}.
            </p>
            <button
              type="button"
              onClick={() => {
                onCityChange(ACTIVE_MARKET.defaultCity);
                onCuisineChange('all');
                onMealTimeChange('all');
                onSearchChange('');
              }}
              className="mt-4 rounded-full bg-brand-magenta px-5 py-2 text-sm font-semibold text-on-brand-magenta hover:bg-brand-strong cursor-pointer"
            >
              Show All Stores
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {results.map(({ restaurant: rest, matchingDishes }) => (
              <article
                key={rest.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-light-outline-variant bg-light-surface shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() => onSelectRestaurant(rest.id)}
                  className="flex flex-1 flex-col text-left cursor-pointer"
                >
                  <div className="relative h-44 w-full overflow-hidden bg-light-surface-container">
                    <SafeImage
                      src={rest.coverImage}
                      alt={rest.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="absolute left-3 top-3 rounded-full bg-brand-magenta px-2.5 py-1 text-[11px] font-bold text-on-brand-magenta shadow-sm">
                      {orderMode === 'pickup'
                        ? `Pickup · ${Math.max(10, rest.deliveryMinutes - 10)} min`
                        : rest.deliveryFee === 0
                        ? 'Free Delivery'
                        : rest.deliveryTime}
                    </span>

                    <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1 rounded-full bg-light-surface px-2.5 py-1 shadow-sm">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      <span className="text-xs font-bold text-light-on-surface tabular-nums">
                        {rest.rating.toFixed(1)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col gap-1 p-3.5">
                    <h3 className="line-clamp-1 text-sm font-bold leading-snug text-light-on-surface transition-colors group-hover:text-brand-magenta">
                      {rest.name}
                    </h3>
                    <p className="line-clamp-1 text-xs text-light-on-surface-variant">
                      {rest.cuisineLabel}
                    </p>

                    <div className="mt-auto flex items-center justify-between gap-2 pt-2.5 text-[11px] font-medium text-light-on-surface-variant">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="h-3.5 w-3.5 text-brand-magenta" />
                        {orderMode === 'pickup'
                          ? `${Math.max(10, rest.deliveryMinutes - 10)} min`
                          : rest.deliveryTime}
                      </span>
                      <span className="font-mono font-semibold text-light-on-surface tabular-nums">
                        Min {formatPKR(rest.minOrder)}
                      </span>
                    </div>
                  </div>
                </button>

                {matchingDishes.length > 0 && (
                  <div className="flex flex-col divide-y divide-light-outline-variant border-t border-light-outline-variant bg-light-surface-container-low px-3.5 py-1.5">
                    {matchingDishes.slice(0, 2).map((dish) => (
                      <button
                        key={dish.id}
                        type="button"
                        onClick={() => onQuickCustomize(rest, dish)}
                        className="flex items-center justify-between gap-2 py-1.5 text-left text-xs hover:text-brand-magenta cursor-pointer"
                      >
                        <span className="truncate font-semibold text-light-on-surface">
                          {dish.name}
                        </span>
                        <span className="shrink-0 font-mono font-bold text-brand-magenta tabular-nums">
                          {formatPKR(dish.price)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Bottom Hub: Add Restaurant / Registered Restaurants / Other Options */}
      <section
        aria-label="Partner and Store Hub"
        className="mt-2 rounded-3xl border border-light-outline-variant bg-light-surface p-5 shadow-sm sm:p-6"
      >
        <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand-magenta">
              {BRAND_CONFIG.name} {ACTIVE_MARKET.defaultCity} Network
            </p>
            <h2 className="font-headline text-xl font-extrabold text-light-on-surface md:text-2xl">
              {t('partnerWithUs')}
            </h2>
          </div>
          <span className="text-xs font-medium text-light-on-surface-variant tabular-nums">
            {restaurants.length} registered stores · {totalDishesCount} official items
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Card 1: Add Your Restaurant */}
          <button
            type="button"
            onClick={isAdmin ? onOpenAdmin : onOpenPartner}
            className="group flex flex-col justify-between gap-4 rounded-2xl border border-light-outline-variant bg-light-surface-container-low p-5 text-left transition-all hover:-translate-y-0.5 hover:border-brand-magenta/60 hover:bg-light-secondary-container/40 cursor-pointer"
          >
            <div className="space-y-2">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-magenta text-on-brand-magenta shadow-xs">
                <Plus className="h-5 w-5" strokeWidth={2.4} />
              </span>
              <h3 className="font-headline text-base font-extrabold text-light-on-surface">
                Add Your Restaurant / Store
              </h3>
              <p className="text-xs leading-relaxed text-light-on-surface-variant">
                Register your {ACTIVE_MARKET.defaultCity} restaurant, bakery, grocery mart, or pharmacy and publish your
                menu live on {BRAND_CONFIG.name}.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-brand-magenta group-hover:translate-x-0.5 transition-transform">
              <span>{isAdmin ? 'Open Admin Store Builder' : 'Register Now'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>

          {/* Card 2: Registered Restaurants */}
          <button
            type="button"
            onClick={isAdmin ? onOpenAdmin : scrollToRegisteredStores}
            className="group flex flex-col justify-between gap-4 rounded-2xl border border-light-outline-variant bg-light-surface-container-low p-5 text-left transition-all hover:-translate-y-0.5 hover:border-brand-magenta/60 hover:bg-light-secondary-container/40 cursor-pointer"
          >
            <div className="space-y-2">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-light-secondary-container text-brand-magenta shadow-xs">
                <Store className="h-5 w-5" strokeWidth={2.2} />
              </span>
              <h3 className="font-headline text-base font-extrabold text-light-on-surface">
                Registered Restaurants &amp; Stores
              </h3>
              <p className="text-xs leading-relaxed text-light-on-surface-variant">
                Browse all {restaurants.length} verified partners in {ACTIVE_MARKET.defaultCity} across 7 official food,
                grocery, produce &amp; care categories.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-brand-magenta group-hover:translate-x-0.5 transition-transform">
              <span>{isAdmin ? 'Manage Stores & Commissions' : 'Browse All Stores'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>

          {/* Card 3: Other / Admin & Support */}
          <button
            type="button"
            onClick={isAdmin ? onOpenAdmin : onOpenSupport}
            className="group flex flex-col justify-between gap-4 rounded-2xl border border-light-outline-variant bg-light-surface-container-low p-5 text-left transition-all hover:-translate-y-0.5 hover:border-brand-magenta/60 hover:bg-light-secondary-container/40 cursor-pointer"
          >
            <div className="space-y-2">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-light-surface-container text-brand-magenta shadow-xs">
                {isAdmin ? (
                  <ShieldCheck className="h-5 w-5" strokeWidth={2.2} />
                ) : (
                  <Headphones className="h-5 w-5" strokeWidth={2.2} />
                )}
              </span>
              <h3 className="font-headline text-base font-extrabold text-light-on-surface">
                {isAdmin ? 'Admin Analytics & Reports' : 'Riders, Support & Other'}
              </h3>
              <p className="text-xs leading-relaxed text-light-on-surface-variant">
                {isAdmin
                  ? 'View order listings, platform commission reports, store payouts, and {ACTIVE_MARKET.defaultCity} delivery analytics.'
                  : 'Need help with a bulk order, rider registration, or partner inquiry? Reach our {ACTIVE_MARKET.defaultCity} team anytime.'}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-brand-magenta group-hover:translate-x-0.5 transition-transform">
              <span>{isAdmin ? 'Open Admin Dashboard' : 'Contact Support'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>
        </div>

        {/* Subtle Admin access link only shown to authorized admin */}
        {!isAdmin && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-light-outline-variant pt-4 text-xs text-light-on-surface-variant">
            <span>Managing {BRAND_CONFIG.name} operations?</span>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-1 font-semibold text-brand-magenta hover:underline cursor-pointer"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Admin Portal</span>
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

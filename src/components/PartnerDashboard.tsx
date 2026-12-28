import { useState } from 'react';
import { Check, Plus, Store, Upload, UtensilsCrossed } from 'lucide-react';
import { BRAND_CONFIG } from '../config/brand';
import { ACTIVE_MARKET } from '../config/markets';
import {
  CITIES,
  MENU_CATEGORIES,
  PRESET_COVERS,
  STANDARD_ADDONS,
  STANDARD_SIZES,
  createStarterMenuForCuisine,
  formatPKR,
} from '../data/seed';
import {
  City,
  CuisineId,
  MenuCategory,
  MenuItem,
  Order,
  OrderStatus,
  Restaurant,
} from '../types/app';
import { SafeImage } from './SafeImage';

interface PartnerDashboardProps {
  restaurants: Restaurant[];
  orders: Order[];
  kitchenOpen: boolean;
  onToggleKitchen: () => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onTrackOrder: (orderId: string) => void;
  onAddRestaurant: (restaurant: Restaurant) => void;
  onAddDish: (restaurantId: string, dish: MenuItem) => void;
}

const CUISINE_OPTIONS: { label: string; id: Exclude<CuisineId, 'all'> }[] = [
  { label: 'Biryani & Desi', id: 'biryani_desi' },
  { label: 'Fast Food', id: 'fast_food' },
  { label: 'Pizza', id: 'pizza' },
  { label: 'Grocery', id: 'grocery' },
  { label: 'Fresh Fruits & Veg', id: 'fresh_produce' },
  { label: 'Sweets & Bakery', id: 'sweets_bakery' },
  { label: 'Medicines', id: 'medicines' },
];

const ORDER_STATUS_PILL: Record<OrderStatus, { label: string; className: string }> = {
  confirmed: { label: 'Confirmed', className: 'bg-light-secondary-container text-brand-magenta' },
  preparing: { label: 'Preparing', className: 'bg-amber-100 text-amber-800' },
  picked_up: { label: 'Rider Picked Up', className: 'bg-light-secondary-container text-brand-magenta' },
  delivered: { label: 'Delivered', className: 'bg-light-tertiary-container text-light-tertiary' },
  declined: { label: 'Declined', className: 'bg-light-error-container text-light-error' },
};

export function PartnerDashboard({
  restaurants,
  orders,
  kitchenOpen,
  onToggleKitchen,
  onUpdateOrderStatus,
  onTrackOrder,
  onAddRestaurant,
  onAddDish,
}: PartnerDashboardProps) {
  const [section, setSection] = useState<'add' | 'menu' | 'orders'>('add');

  // Add Restaurant form state
  const [restName, setRestName] = useState('');
  const [restCity, setRestCity] = useState<City>(ACTIVE_MARKET.defaultCity);
  const [restCuisine, setRestCuisine] = useState<Exclude<CuisineId, 'all'>>('biryani_desi');
  const [restTime, setRestTime] = useState('25-35 min');
  const [restFee, setRestFee] = useState('60');
  const [restCoverUrl, setRestCoverUrl] = useState(PRESET_COVERS[0].url);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [createdBanner, setCreatedBanner] = useState<string | null>(null);

  // Add Dish form state
  const [targetRestId, setTargetRestId] = useState<string>(restaurants[0]?.id ?? '');
  const [dishName, setDishName] = useState('');
  const [dishCategory, setDishCategory] = useState<MenuCategory>('Popular');
  const [dishPrice, setDishPrice] = useState('');
  const [dishDesc, setDishDesc] = useState('');
  const [dishImage, setDishImage] = useState(PRESET_COVERS[0].url);
  const [dishSuccess, setDishSuccess] = useState<string | null>(null);

  const validOrders = orders.filter((o) => o.status !== 'declined');
  const activeOrders = orders.filter(
    (o) => o.status === 'confirmed' || o.status === 'preparing' || o.status === 'picked_up'
  );
  const revenueTotal = validOrders.reduce((sum, o) => sum + o.total, 0);

  const targetRestaurant =
    restaurants.find((r) => r.id === targetRestId) ?? restaurants[0] ?? null;

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRestCoverUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateRestaurant = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = restName.trim();
    if (!trimmed) return;

    const cuisineObj =
      CUISINE_OPTIONS.find((c) => c.id === restCuisine) ?? CUISINE_OPTIONS[0];
    const id = `${trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`;
    const coverImage = restCoverUrl.trim() || PRESET_COVERS[0].url;
    const minutesMatch = restTime.match(/\d+/);
    const deliveryMinutes = minutesMatch ? Number(minutesMatch[0]) + 5 : 25;

    const newRest: Restaurant = {
      id,
      name: trimmed,
      city: restCity,
      cuisines: [cuisineObj.id],
      cuisineLabel: `${cuisineObj.label} · Partner Kitchen`,
      address: `Main Boulevard, ${restCity}`,
      rating: 4.9,
      reviewCount: 'New',
      deliveryTime: restTime.trim() || '25-35 min',
      deliveryMinutes,
      deliveryFee: Math.max(0, Number(restFee) || 0),
      minOrder: 300,
      openingHours: '12 PM – 12 AM',
      promoLabel: 'New',
      coverImage,
      items: createStarterMenuForCuisine(id, cuisineObj.label, coverImage),
    };

    onAddRestaurant(newRest);
    setTargetRestId(newRest.id);
    setDishImage(coverImage);
    setCreatedBanner(newRest.name);
    setRestName('');
    setUploadedFileName('');
  };

  const handleAddDishSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetRestaurant) return;
    const trimmedName = dishName.trim();
    const numericPrice = Math.max(1, Number(dishPrice) || 0);
    if (!trimmedName || !numericPrice) return;

    const newDish: MenuItem = {
      id: `dish-${Date.now()}`,
      restaurantId: targetRestaurant.id,
      name: trimmedName,
      description:
        dishDesc.trim() || `Freshly made ${trimmedName} from ${targetRestaurant.name}.`,
      price: numericPrice,
      image: dishImage.trim() || targetRestaurant.coverImage,
      category: dishCategory,
      badge: dishCategory === 'Deals' ? 'Value Deal' : 'New Dish',
      sizes: STANDARD_SIZES,
      addons: STANDARD_ADDONS,
    };

    onAddDish(targetRestaurant.id, newDish);
    setDishSuccess(`${trimmedName} added to ${targetRestaurant.name}`);
    setDishName('');
    setDishPrice('');
    setDishDesc('');
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 pb-28 pt-5 md:px-6 md:pb-16 md:pt-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-semibold text-brand-magenta">
            {BRAND_CONFIG.name} Partner Portal
          </span>
          <h1 className="font-headline text-xl font-bold text-light-on-surface md:text-2xl">
            Manage Restaurants &amp; Orders
          </h1>
        </div>

        <button
          type="button"
          onClick={onToggleKitchen}
          className={`inline-flex shrink-0 items-center rounded-full px-4 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            kitchenOpen
              ? 'bg-light-tertiary-container text-light-tertiary'
              : 'bg-light-error-container text-light-error'
          }`}
        >
          {kitchenOpen ? 'Accepting Orders' : 'Kitchen Paused'}
        </button>
      </div>

      {/* KPI Cards */}
      <section className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <div className="rounded-2xl border border-light-outline-variant bg-light-surface p-4 shadow-sm">
          <span className="text-xs font-medium text-light-on-surface-variant">
            Listed Restaurants
          </span>
          <p className="mt-1 font-headline text-2xl font-extrabold text-light-on-surface tabular-nums">
            {restaurants.length}
          </p>
        </div>
        <div className="rounded-2xl border border-light-outline-variant bg-light-surface p-4 shadow-sm">
          <span className="text-xs font-medium text-light-on-surface-variant">
            Total Orders
          </span>
          <p className="mt-1 font-headline text-2xl font-extrabold text-light-on-surface tabular-nums">
            {orders.length}
          </p>
        </div>
        <div className="rounded-2xl border border-light-outline-variant bg-light-surface p-4 shadow-sm">
          <span className="text-xs font-medium text-light-on-surface-variant">
            Active Queue
          </span>
          <p className="mt-1 font-headline text-2xl font-extrabold text-light-tertiary tabular-nums">
            {activeOrders.length}
          </p>
        </div>
        <div className="rounded-2xl border border-light-outline-variant bg-light-surface p-4 shadow-sm">
          <span className="text-xs font-medium text-light-on-surface-variant">
            Order Revenue
          </span>
          <p className="mt-1 truncate font-headline text-lg font-extrabold text-brand-magenta tabular-nums sm:text-xl md:text-2xl">
            {formatPKR(revenueTotal)}
          </p>
        </div>
      </section>

      {/* Sub-navigation Tabs */}
      <div
        role="tablist"
        aria-label="Partner portal sections"
        className="no-scrollbar inline-flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-full border border-light-outline-variant bg-light-surface p-1 shadow-xs"
      >
        <button
          role="tab"
          type="button"
          aria-selected={section === 'add'}
          onClick={() => setSection('add')}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors sm:px-4 cursor-pointer ${
            section === 'add'
              ? 'bg-brand-magenta text-on-brand-magenta'
              : 'text-light-on-surface-variant hover:text-light-on-surface'
          }`}
        >
          <Store className="h-3.5 w-3.5" />
          <span>Add Restaurant</span>
        </button>
        <button
          role="tab"
          type="button"
          aria-selected={section === 'menu'}
          onClick={() => setSection('menu')}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors sm:px-4 cursor-pointer ${
            section === 'menu'
              ? 'bg-brand-magenta text-on-brand-magenta'
              : 'text-light-on-surface-variant hover:text-light-on-surface'
          }`}
        >
          <UtensilsCrossed className="h-3.5 w-3.5" />
          <span>Add Dishes</span>
        </button>
        <button
          role="tab"
          type="button"
          aria-selected={section === 'orders'}
          onClick={() => setSection('orders')}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold whitespace-nowrap transition-colors sm:px-4 cursor-pointer tabular-nums ${
            section === 'orders'
              ? 'bg-brand-magenta text-on-brand-magenta'
              : 'text-light-on-surface-variant hover:text-light-on-surface'
          }`}
        >
          <span>Incoming Orders ({activeOrders.length})</span>
        </button>
      </div>

      {/* Section 1: Add New Restaurant */}
      {section === 'add' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreateRestaurant}
            className="flex flex-col gap-4 rounded-2xl border border-light-outline-variant bg-light-surface p-5 shadow-sm lg:col-span-7"
          >
            <div>
              <h2 className="font-headline text-lg font-bold text-light-on-surface">
                Register a New Restaurant
              </h2>
              <p className="text-xs text-light-on-surface-variant">
                Published restaurants appear immediately on the Customer Home page and persist in your browser.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <label htmlFor="p-rest-name" className="text-xs font-semibold text-light-on-surface">
                  Restaurant Name
                </label>
                <input
                  id="p-rest-name"
                  type="text"
                  required
                  value={restName}
                  onChange={(e) => setRestName(e.target.value)}
                  placeholder="e.g., Spice Village Biryani"
                  className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm focus:border-brand-magenta focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="p-rest-city" className="text-xs font-semibold text-light-on-surface">
                  City
                </label>
                <select
                  id="p-rest-city"
                  value={restCity}
                  onChange={(e) => setRestCity(e.target.value as City)}
                  className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3 py-2.5 text-sm focus:border-brand-magenta focus:outline-none"
                >
                  {CITIES.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="p-rest-cuisine" className="text-xs font-semibold text-light-on-surface">
                  Cuisine Category
                </label>
                <select
                  id="p-rest-cuisine"
                  value={restCuisine}
                  onChange={(e) => setRestCuisine(e.target.value as Exclude<CuisineId, 'all'>)}
                  className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3 py-2.5 text-sm focus:border-brand-magenta focus:outline-none"
                >
                  {CUISINE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="p-rest-time" className="text-xs font-semibold text-light-on-surface">
                  Delivery Time
                </label>
                <input
                  id="p-rest-time"
                  type="text"
                  required
                  value={restTime}
                  onChange={(e) => setRestTime(e.target.value)}
                  placeholder="25-35 min"
                  className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm focus:border-brand-magenta focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="p-rest-fee" className="text-xs font-semibold text-light-on-surface">
                  Delivery Fee ({ACTIVE_MARKET.currencySymbol})
                </label>
                <input
                  id="p-rest-fee"
                  type="number"
                  min="0"
                  required
                  value={restFee}
                  onChange={(e) => setRestFee(e.target.value)}
                  className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm tabular-nums focus:border-brand-magenta focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-light-on-surface">
                Choose a Cover Photo (or Upload Your Own)
              </span>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {PRESET_COVERS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setRestCoverUrl(preset.url);
                      setUploadedFileName('');
                    }}
                    className={`overflow-hidden rounded-lg border-2 transition-all cursor-pointer ${
                      restCoverUrl === preset.url
                        ? 'border-brand-magenta ring-2 ring-light-secondary-container'
                        : 'border-transparent opacity-80 hover:opacity-100'
                    }`}
                  >
                    <SafeImage
                      src={preset.url}
                      alt={preset.label}
                      className="h-12 w-full object-cover"
                    />
                  </button>
                ))}
              </div>
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-light-outline bg-light-surface-container-low px-4 py-3 text-xs text-light-on-surface-variant hover:border-brand-magenta">
                <Upload className="h-4 w-4 text-brand-magenta" />
                <span>{uploadedFileName || 'Upload custom cover image from device'}</span>
                <input type="file" accept="image/*" onChange={handleCoverUpload} className="sr-only" />
              </label>
            </div>

            <button
              type="submit"
              className="w-full rounded-full bg-brand-magenta px-6 py-3 text-sm font-semibold text-on-brand-magenta shadow-sm hover:bg-light-primary cursor-pointer"
            >
              Publish Restaurant to Home
            </button>

            {createdBanner && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-light-tertiary-container px-4 py-3 text-xs font-semibold text-light-tertiary">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="h-4 w-4" />
                  {createdBanner} is now live on Customer Home!
                </span>
                <button
                  type="button"
                  onClick={() => setSection('menu')}
                  className="underline cursor-pointer"
                >
                  Add more dishes →
                </button>
              </div>
            )}
          </form>

          {/* Live Preview Card */}
          <div className="flex flex-col gap-3 lg:col-span-5">
            <h3 className="text-sm font-semibold text-light-on-surface-variant">
              Live Storefront Preview
            </h3>
            <div className="overflow-hidden rounded-2xl border border-light-outline-variant bg-light-surface shadow-sm">
              <div className="relative h-48 bg-light-surface-container">
                <SafeImage
                  src={restCoverUrl}
                  alt="Restaurant preview"
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-3 top-3 rounded-full bg-brand-magenta px-3 py-1 text-xs font-semibold text-on-brand-magenta">
                  New
                </span>
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-semibold text-light-on-surface">
                    {restName.trim() || 'Your Restaurant Name'}
                  </h4>
                  <span className="rounded-full bg-light-surface-container px-2.5 py-0.5 font-mono text-xs font-semibold text-light-on-surface-variant tabular-nums">
                    {Number(restFee) === 0 ? 'Free Delivery' : formatPKR(Number(restFee) || 0)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-light-on-surface-variant">
                  {CUISINE_OPTIONS.find((c) => c.id === restCuisine)?.label} · {restCity} ·{' '}
                  {restTime}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Section 2: Add New Dishes to Any Restaurant */}
      {section === 'menu' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleAddDishSubmit}
            className="flex flex-col gap-4 rounded-2xl border border-light-outline-variant bg-light-surface p-5 shadow-sm lg:col-span-6"
          >
            <h2 className="font-headline text-lg font-bold text-light-on-surface">
              Add a New Dish
            </h2>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="d-rest" className="text-xs font-semibold text-light-on-surface">
                Select Restaurant
              </label>
              <select
                id="d-rest"
                value={targetRestaurant?.id ?? ''}
                onChange={(e) => setTargetRestId(e.target.value)}
                className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3 py-2.5 text-sm focus:border-brand-magenta focus:outline-none"
              >
                {restaurants.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.city})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="d-name" className="text-xs font-semibold text-light-on-surface">
                Dish Name
              </label>
              <input
                id="d-name"
                type="text"
                required
                value={dishName}
                onChange={(e) => setDishName(e.target.value)}
                placeholder="e.g., Special Malai Boti Roll"
                className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm focus:border-brand-magenta focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="d-cat" className="text-xs font-semibold text-light-on-surface">
                  Category
                </label>
                <select
                  id="d-cat"
                  value={dishCategory}
                  onChange={(e) => setDishCategory(e.target.value as MenuCategory)}
                  className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3 py-2.5 text-sm focus:border-brand-magenta focus:outline-none"
                >
                  {MENU_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="d-price" className="text-xs font-semibold text-light-on-surface">
                  Price ({ACTIVE_MARKET.currencySymbol})
                </label>
                <input
                  id="d-price"
                  type="number"
                  min="1"
                  required
                  value={dishPrice}
                  onChange={(e) => setDishPrice(e.target.value)}
                  placeholder="450"
                  className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm tabular-nums focus:border-brand-magenta focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="d-desc" className="text-xs font-semibold text-light-on-surface">
                Description
              </label>
              <textarea
                id="d-desc"
                rows={2}
                value={dishDesc}
                onChange={(e) => setDishDesc(e.target.value)}
                placeholder="Describe ingredients, spice level, or sides..."
                className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low p-3 text-sm focus:border-brand-magenta focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {PRESET_COVERS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setDishImage(preset.url)}
                  className={`overflow-hidden rounded-lg border-2 cursor-pointer ${
                    dishImage === preset.url
                      ? 'border-brand-magenta ring-2 ring-light-secondary-container'
                      : 'border-transparent opacity-80 hover:opacity-100'
                  }`}
                >
                  <SafeImage src={preset.url} alt={preset.label} className="h-11 w-full object-cover" />
                </button>
              ))}
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-magenta px-6 py-3 text-sm font-semibold text-on-brand-magenta hover:bg-light-primary cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add Dish to Menu</span>
            </button>

            {dishSuccess && (
              <p className="flex items-center justify-center gap-1.5 text-xs font-semibold text-light-tertiary">
                <Check className="h-4 w-4" />
                {dishSuccess}
              </p>
            )}
          </form>

          {/* Existing Dishes Preview */}
          <div className="flex flex-col gap-3 lg:col-span-6">
            <h3 className="font-headline text-base font-bold text-light-on-surface">
              {targetRestaurant?.name} Menu ({targetRestaurant?.items.length ?? 0} dishes)
            </h3>
            <div className="flex max-h-[500px] flex-col gap-2.5 overflow-y-auto pr-1">
              {targetRestaurant?.items.map((dish) => (
                <div
                  key={dish.id}
                  className="flex items-center gap-3 rounded-2xl border border-light-outline-variant bg-light-surface p-3 shadow-xs"
                >
                  <SafeImage
                    src={dish.image}
                    alt={dish.name}
                    className="h-14 w-14 shrink-0 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-light-on-surface">
                      {dish.name}
                    </p>
                    <p className="text-xs text-light-on-surface-variant">{dish.category}</p>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-semibold text-brand-magenta tabular-nums">
                    {formatPKR(dish.price)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Section 3: Incoming Orders Board */}
      {section === 'orders' && (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {orders.map((order) => {
            const pill = ORDER_STATUS_PILL[order.status];
            return (
              <article
                key={order.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-light-outline-variant bg-light-surface p-5 shadow-sm"
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-light-on-surface tabular-nums">
                          Order #{order.id}
                        </h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${pill.className}`}
                        >
                          {pill.label}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs font-medium text-light-on-surface-variant">
                        {order.restaurantName} · {order.city}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-sm font-bold text-brand-magenta tabular-nums">
                      {formatPKR(order.total)}
                    </span>
                  </div>

                  <p className="text-xs text-light-on-surface">
                    {order.items.map((i) => `${i.qty}x ${i.name}`).join(', ')}
                  </p>
                  <p className="text-xs text-light-on-surface-variant">
                    {order.customerName} ({order.customerPhone}) · {order.address} ·{' '}
                    {order.paymentMethod}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-light-outline-variant pt-3">
                  {order.status === 'confirmed' && (
                    <>
                      <button
                        type="button"
                        onClick={() => onUpdateOrderStatus(order.id, 'preparing')}
                        className="flex-1 rounded-full bg-brand-magenta px-4 py-2 text-xs font-semibold text-on-brand-magenta hover:bg-light-primary cursor-pointer"
                      >
                        Accept &amp; Prepare
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateOrderStatus(order.id, 'declined')}
                        className="rounded-full bg-light-surface-container px-4 py-2 text-xs font-semibold text-light-on-surface-variant hover:bg-light-error-container hover:text-light-error cursor-pointer"
                      >
                        Decline
                      </button>
                    </>
                  )}

                  {order.status === 'preparing' && (
                    <button
                      type="button"
                      onClick={() => onUpdateOrderStatus(order.id, 'picked_up')}
                      className="flex-1 rounded-full bg-light-secondary-container px-4 py-2 text-xs font-semibold text-brand-magenta hover:bg-light-surface-container-high cursor-pointer"
                    >
                      Mark Rider Picked Up
                    </button>
                  )}

                  {order.status === 'picked_up' && (
                    <button
                      type="button"
                      onClick={() => onUpdateOrderStatus(order.id, 'delivered')}
                      className="flex-1 rounded-full bg-light-tertiary-container px-4 py-2 text-xs font-semibold text-light-tertiary hover:opacity-90 cursor-pointer"
                    >
                      Mark Delivered
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onTrackOrder(order.id)}
                    className="rounded-full bg-light-surface-container px-4 py-2 text-xs font-semibold text-light-on-surface hover:bg-light-surface-container-high cursor-pointer"
                  >
                    Live View
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}

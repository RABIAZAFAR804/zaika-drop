import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Bike,
  Download,
  Eye,
  EyeOff,
  Lock,
  Percent,
  Plus,
  ReceiptText,
  Search,
  ShieldCheck,
  Star,
  Store,
  Tag,
  Trash2,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { BRAND_CONFIG } from '../config/brand';
import { useAuth } from '../contexts/AuthContext';
import {
  CUISINES,
  IMAGES,
  MENU_CATEGORIES,
  PRESET_COVERS,
  PROMO_RULES,
  STANDARD_ADDONS,
  STANDARD_SIZES,
  VEHARI_RIDERS,
  createStarterMenuForCuisine,
  formatPKR,
} from '../data/seed';
import { ACTIVE_MARKET } from '../config/markets';
import {
  CuisineId,
  MenuCategory,
  MenuItem,
  Order,
  OrderStatus,
  PaymentMethod,
  Restaurant,
} from '../types/app';
import { SafeImage } from './SafeImage';

interface AdminDashboardProps {
  isAdmin: boolean;
  restaurants: Restaurant[];
  orders: Order[];
  commissionRate: number;
  kitchenOpen: boolean;
  onCommissionRateChange: (rate: number) => void;
  onToggleKitchen: () => void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onTrackOrder: (orderId: string) => void;
  onAddRestaurant: (restaurant: Restaurant) => void;
  onDeleteRestaurant: (restaurantId: string) => void;
  onAddDish: (restaurantId: string, dish: MenuItem) => void;
  onBack: () => void;
}

type AdminTab = 'analytics' | 'orders' | 'commissions' | 'stores' | 'people' | 'other';

interface ManagedUser {
  id: string;
  email: string;
  displayName: string;
  role: 'admin' | 'customer' | 'partner' | 'rider';
}

const STATUS_STYLES: Record<OrderStatus, string> = {
  confirmed: 'bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200',
  preparing: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200',
  picked_up: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-200',
  delivered: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200',
  declined: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200',
};

const STATUS_LABELS: Record<OrderStatus, string> = {
  confirmed: 'Confirmed',
  preparing: 'Preparing',
  picked_up: 'Picked Up',
  delivered: 'Delivered',
  declined: 'Declined',
};

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const csv = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const DEFAULT_STORE_IDS = new Set([
  'al-rehmat-biryani',
  'vehari-karahi-bbq',
  'vehari-crunch',
  'crust-oven-vehari',
  'kisan-grocery-mart',
  'green-basket-produce',
  'mithai-crumb-bakery',
  'sehat-care-pharmacy',
]);

export function AdminDashboard({
  isAdmin,
  restaurants,
  orders,
  commissionRate,
  kitchenOpen,
  onCommissionRateChange,
  onToggleKitchen,
  onUpdateOrderStatus,
  onTrackOrder,
  onAddRestaurant,
  onDeleteRestaurant,
  onAddDish,
  onBack,
}: AdminDashboardProps) {
  const {
    user,
    token,
    loginWithEmail,
    setupAdminPassword,
    adminConfigured,
    adminUsesEnvSecret,
    signingIn,
    authError,
    clearAuthError,
  } = useAuth();
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('analytics');

  // Phase 2: partner/rider account management + rider assignment
  const [managedUsers, setManagedUsers] = useState<ManagedUser[]>([]);
  const [peopleFeedback, setPeopleFeedback] = useState<string | null>(null);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState<'partner' | 'rider' | 'customer'>('partner');
  const [assignOrderId, setAssignOrderId] = useState('');
  const [assignRiderId, setAssignRiderId] = useState('');

  const refreshUsers = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/admin/users', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json().catch(() => null)) as { users?: ManagedUser[] } | null;
      if (res.ok && data?.users) setManagedUsers(data.users);
    } catch {
      /* keep current list */
    }
  };

  useEffect(() => {
    if (isAdmin && token) void refreshUsers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, token]);

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setPeopleFeedback(null);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          displayName: newUserName,
          email: newUserEmail,
          password: newUserPassword,
          role: newUserRole,
        }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error || 'Unable to create user.');
      setPeopleFeedback(`${newUserRole} account created for ${newUserEmail}.`);
      setNewUserName('');
      setNewUserEmail('');
      setNewUserPassword('');
      await refreshUsers();
    } catch (err) {
      setPeopleFeedback(err instanceof Error ? err.message : 'Unable to create user.');
    }
  };

  const handleChangeRole = async (userId: string, role: string) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ role }),
      });
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(data?.error || 'Unable to update role.');
      setPeopleFeedback('Role updated. The user should sign in again to refresh access.');
      await refreshUsers();
    } catch (err) {
      setPeopleFeedback(err instanceof Error ? err.message : 'Unable to update role.');
    }
  };

  const handleAssignRider = async (e: FormEvent) => {
    e.preventDefault();
    if (!token || !assignOrderId || !assignRiderId) return;
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(assignOrderId)}/assign-rider`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ riderId: assignRiderId }),
        }
      );
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        riderName?: string;
      } | null;
      if (!res.ok) throw new Error(data?.error || 'Unable to assign rider.');
      setPeopleFeedback(`Order #${assignOrderId} assigned to ${data?.riderName ?? 'rider'}.`);
    } catch (err) {
      setPeopleFeedback(err instanceof Error ? err.message : 'Unable to assign rider.');
    }
  };

  // Orders filter state
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [orderPaymentFilter, setOrderPaymentFilter] = useState<PaymentMethod | 'all'>('all');

  // Add Store form state
  const [storeName, setStoreName] = useState('');
  const [storeCuisine, setStoreCuisine] = useState<Exclude<CuisineId, 'all'>>('biryani_desi');
  const [storeCuisineLabel, setStoreCuisineLabel] = useState('Biryani · Karahi · Desi');
  const [storeAddress, setStoreAddress] = useState(`Main Street, ${ACTIVE_MARKET.defaultCity}`);
  const [storeDeliveryTime, setStoreDeliveryTime] = useState('25-35 min');
  const [storeDeliveryFee, setStoreDeliveryFee] = useState('0');
  const [storeMinOrder, setStoreMinOrder] = useState('350');
  const [storePromo, setStorePromo] = useState('');
  const [storeCover, setStoreCover] = useState(PRESET_COVERS[0].url);
  const [storeFeedback, setStoreFeedback] = useState<string | null>(null);

  // Add Dish form state
  const [dishStoreId, setDishStoreId] = useState(restaurants[0]?.id ?? 'al-rehmat-biryani');
  const [dishName, setDishName] = useState('');
  const [dishPrice, setDishPrice] = useState('');
  const [dishCategory, setDishCategory] = useState<MenuCategory>('Popular');
  const [dishDescription, setDishDescription] = useState('');
  const [dishImage, setDishImage] = useState(IMAGES.biryani);
  const [dishFeedback, setDishFeedback] = useState<string | null>(null);

  // Analytics calculations
  const validOrders = useMemo(() => orders.filter((o) => o.status !== 'declined'), [orders]);
  const grossRevenue = useMemo(
    () => validOrders.reduce((sum, o) => sum + o.total, 0),
    [validOrders]
  );
  const totalCommission = useMemo(
    () => Math.round((grossRevenue * commissionRate) / 100),
    [grossRevenue, commissionRate]
  );
  const netPayout = grossRevenue - totalCommission;
  const avgOrderValue = validOrders.length > 0 ? grossRevenue / validOrders.length : 0;

  const revenueByCategory = useMemo(() => {
    const restMap = new Map(restaurants.map((r) => [r.id, r]));
    const buckets = new Map<Exclude<CuisineId, 'all'>, number>();
    CUISINES.forEach((c) => {
      if (c.id !== 'all') buckets.set(c.id, 0);
    });
    validOrders.forEach((o) => {
      const rest = restMap.get(o.restaurantId);
      const cat = rest?.cuisines[0] ?? 'biryani_desi';
      buckets.set(cat, (buckets.get(cat) ?? 0) + o.total);
    });
    const rows = Array.from(buckets.entries()).map(([id, total]) => ({
      id,
      label: CUISINES.find((c) => c.id === id)?.label ?? id,
      total,
    }));
    const maxVal = Math.max(...rows.map((r) => r.total), 1);
    return rows.map((r) => ({ ...r, pct: Math.round((r.total / maxVal) * 100) }));
  }, [restaurants, validOrders]);

  const statusBreakdown = useMemo(() => {
    const counts: Record<OrderStatus, number> = {
      confirmed: 0,
      preparing: 0,
      picked_up: 0,
      delivered: 0,
      declined: 0,
    };
    orders.forEach((o) => {
      counts[o.status] = (counts[o.status] ?? 0) + 1;
    });
    const total = Math.max(orders.length, 1);
    return (Object.keys(counts) as OrderStatus[]).map((status) => ({
      status,
      label: STATUS_LABELS[status],
      count: counts[status],
      pct: Math.round((counts[status] / total) * 100),
    }));
  }, [orders]);

  const paymentBreakdown = useMemo(() => {
    const methods: PaymentMethod[] = ACTIVE_MARKET.paymentMethods.map((m) => m.id);
    const totals = new Map<PaymentMethod, number>(methods.map((m) => [m, 0]));
    validOrders.forEach((o) => {
      totals.set(o.paymentMethod, (totals.get(o.paymentMethod) ?? 0) + o.total);
    });
    const denom = Math.max(grossRevenue, 1);
    return methods.map((method) => ({
      method,
      total: totals.get(method) ?? 0,
      pct: Math.round(((totals.get(method) ?? 0) / denom) * 100),
    }));
  }, [validOrders, grossRevenue]);

  const storeFinancials = useMemo(() => {
    const map = new Map<string, { restaurant: Restaurant; ordersCount: number; gross: number }>();
    restaurants.forEach((r) => map.set(r.id, { restaurant: r, ordersCount: 0, gross: 0 }));
    validOrders.forEach((o) => {
      const existing = map.get(o.restaurantId);
      if (existing) {
        existing.ordersCount += 1;
        existing.gross += o.total;
      }
    });
    return Array.from(map.values())
      .map((entry) => {
        const commission = Math.round((entry.gross * commissionRate) / 100);
        return {
          ...entry,
          commission,
          payout: entry.gross - commission,
        };
      })
      .sort((a, b) => b.gross - a.gross);
  }, [restaurants, validOrders, commissionRate]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const statusOk = orderStatusFilter === 'all' || o.status === orderStatusFilter;
      const payOk = orderPaymentFilter === 'all' || o.paymentMethod === orderPaymentFilter;
      const textOk =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        o.restaurantName.toLowerCase().includes(q);
      return statusOk && payOk && textOk;
    });
  }, [orders, orderSearch, orderStatusFilter, orderPaymentFilter]);

  // Strict Admin Email Gate
  if (!isAdmin) {
    const handleAdminSubmit = async (e: FormEvent) => {
      e.preventDefault();
      if (!adminConfigured) {
        await setupAdminPassword(adminPassword, 'ZaikaDrop Admin');
      } else {
        await loginWithEmail(BRAND_CONFIG.adminEmail, adminPassword);
      }
      setAdminPassword('');
    };

    return (
      <main className="mx-auto flex w-full max-w-md flex-1 items-center justify-center px-4 py-16">
        <section className="w-full rounded-3xl border border-light-outline-variant bg-light-surface p-7 text-center shadow-sm sm:p-8">
          <span className="mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-light-secondary-container text-brand-magenta">
            <Lock className="h-7 w-7" />
          </span>
          <h1 className="font-headline text-2xl font-extrabold text-light-on-surface">
            {adminConfigured ? 'Admin Sign In' : 'First-Time Admin Setup'}
          </h1>
          <p className="mx-auto mt-2 text-xs leading-relaxed text-light-on-surface-variant sm:text-sm">
            {adminConfigured
              ? `Enter the password for ${BRAND_CONFIG.adminEmail} to open analytics, orders, and commissions.`
              : `Create your admin password once for ${BRAND_CONFIG.adminEmail}. It will be securely hashed on the server.`}
          </p>
          {user && user.email.toLowerCase() !== BRAND_CONFIG.adminEmail.toLowerCase() && (
            <p className="mt-3 rounded-xl bg-light-surface-container px-4 py-2 text-xs text-light-on-surface-variant">
              Currently signed in as <strong className="text-light-on-surface">{user.email}</strong>
            </p>
          )}
          {authError && (
            <p className="mt-3 rounded-xl bg-light-error-container px-3 py-2 text-xs font-medium text-light-error">
              {authError}
            </p>
          )}
          <form onSubmit={(e) => void handleAdminSubmit(e)} className="mt-5 space-y-3 text-left">
            <label className="block space-y-1 text-xs font-semibold text-light-on-surface">
              <span>Admin Email</span>
              <input
                type="email"
                value={BRAND_CONFIG.adminEmail}
                disabled
                className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container px-3.5 py-2.5 text-sm font-normal text-light-on-surface-variant"
              />
            </label>
            <label className="block space-y-1 text-xs font-semibold text-light-on-surface">
              <span>{adminConfigured ? 'Password' : 'Choose Password (min 8 characters)'}</span>
              <div className="flex items-center gap-2 rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 focus-within:border-brand-magenta">
                <input
                  type={showAdminPassword ? 'text' : 'password'}
                  required
                  minLength={adminConfigured ? 1 : 8}
                  value={adminPassword}
                  onChange={(e) => {
                    clearAuthError();
                    setAdminPassword(e.target.value);
                  }}
                  placeholder={adminConfigured ? 'Enter admin password' : 'Create strong password'}
                  className="w-full bg-transparent text-sm font-normal text-light-on-surface focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowAdminPassword((prev) => !prev)}
                  aria-label={showAdminPassword ? 'Hide password' : 'Show password'}
                  className="shrink-0 text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
                >
                  {showAdminPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {adminConfigured && (
                <p className="pt-0.5 text-[11px] font-normal leading-snug text-light-on-surface-variant">
                  {adminUsesEnvSecret
                    ? 'Use the ADMIN_PASSWORD from Settings → Secrets (not your Gmail password).'
                    : 'Use the admin password created during first-time setup (not your Gmail password).'}
                </p>
              )}
            </label>
            <button
              type="submit"
              disabled={signingIn}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-magenta px-5 py-2.5 text-sm font-bold text-on-brand-magenta shadow-sm hover:bg-brand-strong disabled:opacity-60 cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>
                {signingIn
                  ? 'Verifying...'
                  : adminConfigured
                  ? 'Unlock Admin Panel'
                  : 'Set Password & Unlock Admin'}
              </span>
            </button>
          </form>
          <button
            type="button"
            onClick={onBack}
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-light-on-surface-variant hover:text-brand-magenta cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Storefront</span>
          </button>
        </section>
      </main>
    );
  }

  const handleExportOrdersCsv = () => {
    downloadCsv(
      'zaikadrop-orders-report-vehari.csv',
      [
        'Order ID',
        'Store',
        'Customer',
        'Phone',
        'Address',
        'Mode',
        'Status',
        'Payment',
        `Subtotal (${ACTIVE_MARKET.currencyCode})`,
        `Discount (${ACTIVE_MARKET.currencyCode})`,
        `Total (${ACTIVE_MARKET.currencyCode})`,
        `Commission (${commissionRate}%)`,
        'Placed At',
      ],
      filteredOrders.map((o) => [
        o.id,
        o.restaurantName,
        o.customerName,
        o.customerPhone,
        o.address,
        o.orderMode,
        STATUS_LABELS[o.status],
        o.paymentMethod,
        o.subtotal,
        o.discount,
        o.total,
        o.status === 'declined' ? 0 : Math.round((o.total * commissionRate) / 100),
        o.placedAt,
      ])
    );
  };

  const handleExportCommissionCsv = () => {
    downloadCsv(
      'zaikadrop-commission-report-vehari.csv',
      [
        'Store ID',
        'Store Name',
        'Category',
        'Orders',
        `Gross Sales (${ACTIVE_MARKET.currencyCode})`,
        `Commission @ ${commissionRate}% (${ACTIVE_MARKET.currencyCode})`,
        `Net Payout (${ACTIVE_MARKET.currencyCode})`,
      ],
      storeFinancials.map((row) => [
        row.restaurant.id,
        row.restaurant.name,
        row.restaurant.cuisineLabel,
        row.ordersCount,
        row.gross,
        row.commission,
        row.payout,
      ])
    );
  };

  const handleCreateStore = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = storeName.trim();
    if (!trimmed) {
      setStoreFeedback('Please enter a restaurant or store name.');
      return;
    }
    const id = `store-${trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`;
    const deliveryFeeNum = Math.max(0, Number(storeDeliveryFee) || 0);
    const minOrderNum = Math.max(0, Number(storeMinOrder) || 300);
    const label =
      storeCuisineLabel.trim() ||
      CUISINES.find((c) => c.id === storeCuisine)?.label ||
      'Local Store';

    const newStore: Restaurant = {
      id,
      name: trimmed,
      city: ACTIVE_MARKET.defaultCity,
      cuisines: [storeCuisine],
      cuisineLabel: label,
      address: storeAddress.trim() || ACTIVE_MARKET.defaultCity,
      rating: 4.8,
      reviewCount: 'New',
      deliveryTime: storeDeliveryTime.trim() || '25-35 min',
      deliveryMinutes: 30,
      deliveryFee: deliveryFeeNum,
      minOrder: minOrderNum,
      openingHours: '10 AM – 12 AM',
      promoLabel: storePromo.trim() || undefined,
      coverImage: storeCover,
      items: createStarterMenuForCuisine(id, label, storeCover),
    };

    onAddRestaurant(newStore);
    setDishStoreId(id);
    setStoreName('');
    setStorePromo('');
    setStoreFeedback(`"${trimmed}" is now live on the storefront with starter items!`);
    window.setTimeout(() => setStoreFeedback(null), 4000);
  };

  const handleCreateDish = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = dishName.trim();
    const priceNum = Number(dishPrice);
    if (!trimmedName || !priceNum || priceNum <= 0) {
      setDishFeedback(`Enter a valid item name and price in ${ACTIVE_MARKET.currencyCode}.`);
      return;
    }
    const newItem: MenuItem = {
      id: `${dishStoreId}-item-${Date.now()}`,
      restaurantId: dishStoreId,
      name: trimmedName,
      description: dishDescription.trim() || `Freshly prepared and packed for ${ACTIVE_MARKET.defaultCity} delivery.`,
      price: Math.round(priceNum),
      image: dishImage,
      category: dishCategory,
      badge: 'Admin Added',
      sizes: STANDARD_SIZES,
      addons: STANDARD_ADDONS,
    };
    onAddDish(dishStoreId, newItem);
    setDishName('');
    setDishPrice('');
    setDishDescription('');
    setDishFeedback(`Added "${trimmedName}" to the selected store!`);
    window.setTimeout(() => setDishFeedback(null), 4000);
  };

  const tabs: { id: AdminTab; label: string; icon: typeof BarChart3 }[] = [
    { id: 'analytics', label: 'Overview & Analytics', icon: BarChart3 },
    { id: 'orders', label: 'Orders & Reports', icon: ReceiptText },
    { id: 'commissions', label: 'Commission', icon: Percent },
    { id: 'stores', label: 'Stores & Menu', icon: Store },
    { id: 'people', label: 'Partners & Riders', icon: ShieldCheck },
    { id: 'other', label: 'Riders & Other', icon: Bike },
  ];

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 pb-14 pt-6 md:px-6">
      {/* Header Banner */}
      <section className="flex flex-col justify-between gap-4 rounded-3xl bg-gradient-to-br from-brand-magenta via-brand-strong to-brand-deep p-6 text-on-brand-magenta shadow-md sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Authorized Admin Panel</span>
          </div>
          <h1 className="font-headline text-2xl font-extrabold sm:text-3xl">
            {BRAND_CONFIG.name} Command Center
          </h1>
          <p className="text-xs text-white/85 sm:text-sm">
            Signed in as {user?.email} · {ACTIVE_MARKET.defaultCity} operations, commissions &amp; analytics
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onToggleKitchen}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
              kitchenOpen
                ? 'bg-white text-brand-magenta hover:bg-white/90'
                : 'bg-red-600 text-white hover:bg-red-700'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${kitchenOpen ? 'bg-emerald-500' : 'bg-white'}`}
            />
            <span>{kitchenOpen ? 'Platform Open' : 'Orders Paused'}</span>
          </button>

          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>User Storefront</span>
          </button>
        </div>
      </section>

      {/* Tabs */}
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2.5 text-xs font-bold transition-all cursor-pointer sm:text-sm ${
                active
                  ? 'border-brand-magenta bg-brand-magenta text-on-brand-magenta shadow-sm'
                  : 'border-light-outline-variant bg-light-surface text-light-on-surface hover:border-brand-magenta/50'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Overview & Analytics */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {[
              { label: 'Gross Revenue', value: formatPKR(grossRevenue), icon: TrendingUp },
              {
                label: `Commission (${commissionRate}%)`,
                value: formatPKR(totalCommission),
                icon: Percent,
              },
              { label: 'Partner Payout', value: formatPKR(netPayout), icon: Wallet },
              { label: 'Total Orders', value: String(orders.length), icon: ReceiptText },
              { label: 'Registered Stores', value: String(restaurants.length), icon: Store },
              { label: 'Avg Order Value', value: formatPKR(avgOrderValue), icon: BarChart3 },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <article
                  key={kpi.label}
                  className="rounded-2xl border border-light-outline-variant bg-light-surface p-4 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-light-on-surface-variant">
                      {kpi.label}
                    </span>
                    <Icon className="h-4 w-4 text-brand-magenta" />
                  </div>
                  <p className="mt-2 font-mono text-lg font-extrabold text-light-on-surface tabular-nums">
                    {kpi.value}
                  </p>
                </article>
              );
            })}
          </section>

          <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Revenue by Category */}
            <article className="rounded-2xl border border-light-outline-variant bg-light-surface p-5 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-headline text-base font-extrabold text-light-on-surface">
                  Revenue by Category
                </h2>
                <span className="text-xs font-medium text-light-on-surface-variant">
                  {ACTIVE_MARKET.defaultCity} {ACTIVE_MARKET.currencyCode}
                </span>
              </div>
              <div className="space-y-3">
                {revenueByCategory.map((row) => (
                  <div key={row.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-light-on-surface">{row.label}</span>
                      <span className="font-mono font-bold text-light-on-surface tabular-nums">
                        {formatPKR(row.total)}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-light-surface-container">
                      <div
                        className="h-full rounded-full bg-brand-magenta transition-all duration-500"
                        style={{ width: `${row.total > 0 ? Math.max(row.pct, 4) : 0}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </article>

            {/* Orders by Status & Payment Mix */}
            <div className="flex flex-col gap-5">
              <article className="rounded-2xl border border-light-outline-variant bg-light-surface p-5 shadow-sm">
                <h2 className="mb-4 font-headline text-base font-extrabold text-light-on-surface">
                  Orders by Status
                </h2>
                <div className="space-y-2.5">
                  {statusBreakdown.map((item) => (
                    <div key={item.status} className="flex items-center gap-3 text-xs">
                      <span
                        className={`w-24 shrink-0 rounded-full px-2.5 py-1 text-center font-bold ${STATUS_STYLES[item.status]}`}
                      >
                        {item.label}
                      </span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-light-surface-container">
                        <div
                          className="h-full rounded-full bg-brand-strong transition-all"
                          style={{ width: `${item.pct}%` }}
                        />
                      </div>
                      <span className="w-8 text-right font-mono font-bold text-light-on-surface tabular-nums">
                        {item.count}
                      </span>
                    </div>
                  ))}
                </div>
              </article>

              <article className="rounded-2xl border border-light-outline-variant bg-light-surface p-5 shadow-sm">
                <h2 className="mb-3 font-headline text-base font-extrabold text-light-on-surface">
                  Payment Methods Mix
                </h2>
                <div className="grid grid-cols-2 gap-3">
                  {paymentBreakdown.map((p) => (
                    <div
                      key={p.method}
                      className="rounded-xl border border-light-outline-variant bg-light-surface-container-low p-3"
                    >
                      <p className="text-[11px] font-semibold text-light-on-surface-variant">
                        {p.method}
                      </p>
                      <p className="mt-0.5 font-mono text-sm font-extrabold text-light-on-surface tabular-nums">
                        {formatPKR(p.total)}
                      </p>
                      <p className="text-[10px] font-bold text-brand-magenta tabular-nums">
                        {p.pct}% of gross
                      </p>
                    </div>
                  ))}
                </div>
              </article>
            </div>
          </section>

          {/* Top Performing Stores */}
          <section className="overflow-hidden rounded-2xl border border-light-outline-variant bg-light-surface shadow-sm">
            <div className="flex items-center justify-between border-b border-light-outline-variant px-5 py-4">
              <h2 className="font-headline text-base font-extrabold text-light-on-surface">
                Top Performing {ACTIVE_MARKET.defaultCity} Stores
              </h2>
              <button
                type="button"
                onClick={handleExportCommissionCsv}
                className="inline-flex items-center gap-1.5 rounded-full border border-light-outline-variant px-3 py-1.5 text-xs font-semibold text-light-on-surface hover:border-brand-magenta hover:text-brand-magenta cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export CSV</span>
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead className="bg-light-surface-container-low text-[11px] uppercase tracking-wider text-light-on-surface-variant">
                  <tr>
                    <th className="px-5 py-3">Store</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3 text-right">Orders</th>
                    <th className="px-4 py-3 text-right">Gross Sales</th>
                    <th className="px-4 py-3 text-right">Commission ({commissionRate}%)</th>
                    <th className="px-5 py-3 text-right">Net Payout</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {storeFinancials.map((row) => (
                    <tr key={row.restaurant.id} className="hover:bg-light-surface-container-low/60">
                      <td className="px-5 py-3 font-bold text-light-on-surface">
                        {row.restaurant.name}
                      </td>
                      <td className="px-4 py-3 text-light-on-surface-variant">
                        {row.restaurant.cuisineLabel}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">
                        {row.ordersCount}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">
                        {formatPKR(row.gross)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-brand-magenta tabular-nums">
                        {formatPKR(row.commission)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {formatPKR(row.payout)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: Orders Listing & Reports */}
      {activeTab === 'orders' && (
        <section className="space-y-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-light-outline-variant bg-light-surface p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-1 flex-wrap items-center gap-2.5">
              <div className="flex min-w-[220px] flex-1 items-center gap-2 rounded-full border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2">
                <Search className="h-4 w-4 text-light-on-surface-variant" />
                <input
                  type="search"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search order ID, customer, store, phone..."
                  className="w-full bg-transparent text-xs text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none"
                />
              </div>

              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value as OrderStatus | 'all')}
                aria-label="Filter by order status"
                className="rounded-full border border-light-outline-variant bg-light-surface px-3.5 py-2 text-xs font-semibold text-light-on-surface focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="confirmed">Confirmed</option>
                <option value="preparing">Preparing</option>
                <option value="picked_up">Picked Up</option>
                <option value="delivered">Delivered</option>
                <option value="declined">Declined</option>
              </select>

              <select
                value={orderPaymentFilter}
                onChange={(e) => setOrderPaymentFilter(e.target.value as PaymentMethod | 'all')}
                aria-label="Filter by payment method"
                className="rounded-full border border-light-outline-variant bg-light-surface px-3.5 py-2 text-xs font-semibold text-light-on-surface focus:outline-none"
              >
                <option value="all">All Payments</option>
                {ACTIVE_MARKET.paymentMethods.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={handleExportOrdersCsv}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-brand-magenta px-4 py-2 text-xs font-bold text-on-brand-magenta hover:bg-brand-strong cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Orders CSV</span>
            </button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-light-outline-variant bg-light-surface shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-xs">
                <thead className="bg-light-surface-container-low text-[11px] uppercase tracking-wider text-light-on-surface-variant">
                  <tr>
                    <th className="px-4 py-3">Order ID</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Store</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3 text-right">Comm. ({commissionRate}%)</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="px-4 py-10 text-center text-sm text-light-on-surface-variant"
                      >
                        No orders matched your filters.
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((o) => {
                      const comm =
                        o.status === 'declined' ? 0 : Math.round((o.total * commissionRate) / 100);
                      return (
                        <tr key={o.id} className="hover:bg-light-surface-container-low/60">
                          <td className="px-4 py-3 font-mono font-bold text-light-on-surface">
                            #{o.id}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-light-on-surface">{o.customerName}</p>
                            <p className="text-[11px] text-light-on-surface-variant">
                              {o.customerPhone}
                            </p>
                          </td>
                          <td className="px-4 py-3 font-medium text-light-on-surface">
                            {o.restaurantName}
                          </td>
                          <td className="px-4 py-3 text-light-on-surface-variant">
                            {o.paymentMethod}
                            <p className="text-[11px] font-semibold">
                              {o.paymentStatus ?? 'unpaid'}
                              {o.riderName ? ` · Rider: ${o.riderName}` : ''}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">
                            {formatPKR(o.total)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-bold text-brand-magenta tabular-nums">
                            {formatPKR(comm)}
                          </td>
                          <td className="px-4 py-3">
                            <select
                              value={o.status}
                              onChange={(e) =>
                                onUpdateOrderStatus(o.id, e.target.value as OrderStatus)
                              }
                              aria-label={`Update status for order ${o.id}`}
                              className={`rounded-full px-2.5 py-1 text-[11px] font-bold focus:outline-none cursor-pointer ${STATUS_STYLES[o.status]}`}
                            >
                              <option value="confirmed">Confirmed</option>
                              <option value="preparing">Preparing</option>
                              <option value="picked_up">Picked Up</option>
                              <option value="delivered">Delivered</option>
                              <option value="declined">Declined</option>
                            </select>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => onTrackOrder(o.id)}
                              className="rounded-full border border-light-outline-variant px-3 py-1 text-[11px] font-semibold text-light-on-surface hover:border-brand-magenta hover:text-brand-magenta cursor-pointer"
                            >
                              Track
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: Commission Settings & Store Payouts */}
      {activeTab === 'commissions' && (
        <section className="space-y-5">
          <article className="flex flex-col justify-between gap-4 rounded-2xl border border-light-outline-variant bg-light-surface p-5 shadow-sm md:flex-row md:items-center">
            <div className="space-y-1">
              <h2 className="font-headline text-lg font-extrabold text-light-on-surface">
                Platform Commission Rate
              </h2>
              <p className="text-xs text-light-on-surface-variant">
                Applies across all {ACTIVE_MARKET.defaultCity} restaurants, grocery marts, bakeries &amp; pharmacies.
                Saved automatically in your browser.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <input
                type="range"
                min={0}
                max={40}
                step={1}
                value={commissionRate}
                onChange={(e) => onCommissionRateChange(Number(e.target.value))}
                aria-label="Platform commission percentage"
                className="w-40 accent-[#14532D]"
              />
              <div className="inline-flex items-center gap-1 rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3 py-1.5">
                <input
                  type="number"
                  min={0}
                  max={40}
                  value={commissionRate}
                  onChange={(e) =>
                    onCommissionRateChange(
                      Math.min(40, Math.max(0, Number(e.target.value) || 0))
                    )
                  }
                  className="w-12 bg-transparent text-right font-mono text-base font-extrabold text-brand-magenta focus:outline-none tabular-nums"
                />
                <span className="font-mono text-sm font-bold text-light-on-surface-variant">%</span>
              </div>
            </div>
          </article>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <article className="rounded-2xl border border-light-outline-variant bg-light-surface p-5 shadow-sm">
              <p className="text-xs font-semibold text-light-on-surface-variant">
                Total Gross Order Volume
              </p>
              <p className="mt-1 font-mono text-2xl font-extrabold text-light-on-surface tabular-nums">
                {formatPKR(grossRevenue)}
              </p>
            </article>
            <article className="rounded-2xl border border-brand-magenta/30 bg-light-secondary-container/40 p-5 shadow-sm">
              <p className="text-xs font-semibold text-brand-magenta">
                Platform Commission Earned ({commissionRate}%)
              </p>
              <p className="mt-1 font-mono text-2xl font-extrabold text-brand-magenta tabular-nums">
                {formatPKR(totalCommission)}
              </p>
            </article>
            <article className="rounded-2xl border border-light-outline-variant bg-light-surface p-5 shadow-sm">
              <p className="text-xs font-semibold text-light-on-surface-variant">
                Net Payable to Partners
              </p>
              <p className="mt-1 font-mono text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {formatPKR(netPayout)}
              </p>
            </article>
          </div>

          <div className="overflow-hidden rounded-2xl border border-light-outline-variant bg-light-surface shadow-sm">
            <div className="flex items-center justify-between border-b border-light-outline-variant px-5 py-4">
              <h3 className="font-headline text-base font-extrabold text-light-on-surface">
                Per-Store Commission Breakdown
              </h3>
              <button
                type="button"
                onClick={handleExportCommissionCsv}
                className="inline-flex items-center gap-1.5 rounded-full bg-brand-magenta px-4 py-2 text-xs font-bold text-on-brand-magenta hover:bg-brand-strong cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export Commission CSV</span>
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead className="bg-light-surface-container-low text-[11px] uppercase tracking-wider text-light-on-surface-variant">
                  <tr>
                    <th className="px-5 py-3">Partner Store</th>
                    <th className="px-4 py-3 text-right">Valid Orders</th>
                    <th className="px-4 py-3 text-right">Gross Sales</th>
                    <th className="px-4 py-3 text-right">Commission ({commissionRate}%)</th>
                    <th className="px-5 py-3 text-right">Net Payout</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {storeFinancials.map((row) => (
                    <tr key={row.restaurant.id} className="hover:bg-light-surface-container-low/60">
                      <td className="px-5 py-3 font-bold text-light-on-surface">
                        {row.restaurant.name}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums">
                        {row.ordersCount}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums">
                        {formatPKR(row.gross)}
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-brand-magenta tabular-nums">
                        {formatPKR(row.commission)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {formatPKR(row.payout)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* TAB 4: Add Restaurant, Registered Stores & Add Dish */}
      {activeTab === 'stores' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Register New Restaurant / Store */}
            <form
              onSubmit={handleCreateStore}
              className="space-y-4 rounded-2xl border border-light-outline-variant bg-light-surface p-5 shadow-sm"
            >
              <div className="flex items-center gap-2">
                <Plus className="h-5 w-5 text-brand-magenta" />
                <h2 className="font-headline text-base font-extrabold text-light-on-surface">
                  Register New {ACTIVE_MARKET.defaultCity} Store
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-xs font-semibold text-light-on-surface sm:col-span-2">
                  <span>Store / Restaurant Name</span>
                  <input
                    required
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder={`e.g. Royal Charga House ${ACTIVE_MARKET.defaultCity}`}
                    className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm font-normal focus:border-brand-magenta focus:outline-none"
                  />
                </label>

                <label className="space-y-1 text-xs font-semibold text-light-on-surface">
                  <span>Official Category</span>
                  <select
                    value={storeCuisine}
                    onChange={(e) => {
                      const val = e.target.value as Exclude<CuisineId, 'all'>;
                      setStoreCuisine(val);
                      setStoreCuisineLabel(CUISINES.find((c) => c.id === val)?.label ?? '');
                    }}
                    className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3 py-2.5 text-sm font-normal focus:border-brand-magenta focus:outline-none"
                  >
                    {CUISINES.filter((c) => c.id !== 'all').map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs font-semibold text-light-on-surface">
                  <span>Cuisine / Tagline</span>
                  <input
                    value={storeCuisineLabel}
                    onChange={(e) => setStoreCuisineLabel(e.target.value)}
                    placeholder="e.g. BBQ · Karahi · Tikka"
                    className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3 py-2.5 text-sm font-normal focus:border-brand-magenta focus:outline-none"
                  />
                </label>

                <label className="space-y-1 text-xs font-semibold text-light-on-surface sm:col-span-2">
                  <span>{ACTIVE_MARKET.defaultCity} Street Address</span>
                  <input
                    value={storeAddress}
                    onChange={(e) => setStoreAddress(e.target.value)}
                    placeholder={`Main Street, Near City Center, ${ACTIVE_MARKET.defaultCity}`}
                    className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm font-normal focus:border-brand-magenta focus:outline-none"
                  />
                </label>

                <label className="space-y-1 text-xs font-semibold text-light-on-surface">
                  <span>Delivery Time</span>
                  <input
                    value={storeDeliveryTime}
                    onChange={(e) => setStoreDeliveryTime(e.target.value)}
                    className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3 py-2.5 text-sm font-normal focus:border-brand-magenta focus:outline-none"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1 text-xs font-semibold text-light-on-surface">
                    <span>Fee ({ACTIVE_MARKET.currencySymbol})</span>
                    <input
                      type="number"
                      min={0}
                      value={storeDeliveryFee}
                      onChange={(e) => setStoreDeliveryFee(e.target.value)}
                      className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3 py-2.5 text-sm font-normal focus:border-brand-magenta focus:outline-none"
                    />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-light-on-surface">
                    <span>Min ({ACTIVE_MARKET.currencySymbol})</span>
                    <input
                      type="number"
                      min={0}
                      value={storeMinOrder}
                      onChange={(e) => setStoreMinOrder(e.target.value)}
                      className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3 py-2.5 text-sm font-normal focus:border-brand-magenta focus:outline-none"
                    />
                  </label>
                </div>

                <label className="space-y-1 text-xs font-semibold text-light-on-surface">
                  <span>Cover Photo</span>
                  <select
                    value={storeCover}
                    onChange={(e) => setStoreCover(e.target.value)}
                    className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3 py-2.5 text-sm font-normal focus:border-brand-magenta focus:outline-none"
                  >
                    {PRESET_COVERS.map((preset) => (
                      <option key={preset.label} value={preset.url}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs font-semibold text-light-on-surface">
                  <span>Promo Label (optional)</span>
                  <input
                    value={storePromo}
                    onChange={(e) => setStorePromo(e.target.value)}
                    placeholder="e.g. 20% OFF Launch"
                    className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3 py-2.5 text-sm font-normal focus:border-brand-magenta focus:outline-none"
                  />
                </label>
              </div>

              {storeFeedback && (
                <p className="rounded-xl bg-light-secondary-container px-3.5 py-2 text-xs font-semibold text-brand-magenta">
                  {storeFeedback}
                </p>
              )}

              <button
                type="submit"
                className="w-full rounded-full bg-brand-magenta py-2.5 text-sm font-bold text-on-brand-magenta shadow-sm hover:bg-brand-strong cursor-pointer"
              >
                Publish Store to {BRAND_CONFIG.name}
              </button>
            </form>

            {/* Add Dish / Item Form */}
            <form
              onSubmit={handleCreateDish}
              className="space-y-4 rounded-2xl border border-light-outline-variant bg-light-surface p-5 shadow-sm"
            >
              <div className="flex items-center gap-2">
                <Tag className="h-5 w-5 text-brand-magenta" />
                <h2 className="font-headline text-base font-extrabold text-light-on-surface">
                  Add Item / Dish to Store
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-xs font-semibold text-light-on-surface sm:col-span-2">
                  <span>Target Store</span>
                  <select
                    value={dishStoreId}
                    onChange={(e) => setDishStoreId(e.target.value)}
                    className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3 py-2.5 text-sm font-normal focus:border-brand-magenta focus:outline-none"
                  >
                    {restaurants.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs font-semibold text-light-on-surface">
                  <span>Item / Dish Name</span>
                  <input
                    required
                    value={dishName}
                    onChange={(e) => setDishName(e.target.value)}
                    placeholder="e.g. Special Matka Biryani"
                    className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm font-normal focus:border-brand-magenta focus:outline-none"
                  />
                </label>

                <label className="space-y-1 text-xs font-semibold text-light-on-surface">
                  <span>Price ({ACTIVE_MARKET.currencyCode})</span>
                  <input
                    required
                    type="number"
                    min={1}
                    value={dishPrice}
                    onChange={(e) => setDishPrice(e.target.value)}
                    placeholder="590"
                    className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm font-normal focus:border-brand-magenta focus:outline-none"
                  />
                </label>

                <label className="space-y-1 text-xs font-semibold text-light-on-surface">
                  <span>Menu Section</span>
                  <select
                    value={dishCategory}
                    onChange={(e) => setDishCategory(e.target.value as MenuCategory)}
                    className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3 py-2.5 text-sm font-normal focus:border-brand-magenta focus:outline-none"
                  >
                    {MENU_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs font-semibold text-light-on-surface">
                  <span>Item Image</span>
                  <select
                    value={dishImage}
                    onChange={(e) => setDishImage(e.target.value)}
                    className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3 py-2.5 text-sm font-normal focus:border-brand-magenta focus:outline-none"
                  >
                    {PRESET_COVERS.map((preset) => (
                      <option key={preset.label} value={preset.url}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs font-semibold text-light-on-surface sm:col-span-2">
                  <span>Short Description</span>
                  <textarea
                    rows={2}
                    value={dishDescription}
                    onChange={(e) => setDishDescription(e.target.value)}
                    placeholder="Describe ingredients, portion size, or pack details..."
                    className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2 text-sm font-normal focus:border-brand-magenta focus:outline-none"
                  />
                </label>
              </div>

              {dishFeedback && (
                <p className="rounded-xl bg-light-secondary-container px-3.5 py-2 text-xs font-semibold text-brand-magenta">
                  {dishFeedback}
                </p>
              )}

              <button
                type="submit"
                className="w-full rounded-full bg-brand-strong py-2.5 text-sm font-bold text-on-brand-magenta shadow-sm hover:bg-brand-deep cursor-pointer"
              >
                Add Item to Selected Store
              </button>
            </form>
          </div>

          {/* Registered Stores Directory */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-lg font-extrabold text-light-on-surface">
                Registered Restaurants &amp; Stores ({restaurants.length})
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {restaurants.map((rest) => {
                const isCustom = !DEFAULT_STORE_IDS.has(rest.id);
                return (
                  <article
                    key={rest.id}
                    className="flex gap-3 rounded-2xl border border-light-outline-variant bg-light-surface p-3.5 shadow-sm"
                  >
                    <SafeImage
                      src={rest.coverImage}
                      alt={rest.name}
                      className="h-20 w-20 shrink-0 rounded-xl object-cover"
                    />
                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="line-clamp-1 text-sm font-bold text-light-on-surface">
                            {rest.name}
                          </h3>
                          {isCustom && (
                            <button
                              type="button"
                              onClick={() => onDeleteRestaurant(rest.id)}
                              aria-label={`Remove ${rest.name}`}
                              className="text-light-error hover:opacity-80 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                        <p className="line-clamp-1 text-xs text-light-on-surface-variant">
                          {rest.cuisineLabel}
                        </p>
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-semibold">
                        <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                          <Star className="h-3 w-3 fill-current" />
                          {rest.rating.toFixed(1)}
                        </span>
                        <span className="text-brand-magenta tabular-nums">
                          {rest.items.length} official items
                        </span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB: Partner / rider accounts + assignment (Phase 2) */}
      {activeTab === 'people' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <section className="rounded-2xl border border-light-outline-variant bg-light-surface p-5 shadow-sm">
            <h2 className="font-headline text-base font-extrabold text-light-on-surface">
              Create Partner / Rider Account
            </h2>
            <p className="mt-1 text-xs text-light-on-surface-variant">
              Public signup always creates a customer. Partner and rider accounts are created
              here by admin only.
            </p>
            <form onSubmit={handleCreateUser} className="mt-4 space-y-3">
              <input
                value={newUserName}
                onChange={(e) => setNewUserName(e.target.value)}
                placeholder="Full name"
                className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm focus:border-brand-magenta focus:outline-none"
              />
              <input
                value={newUserEmail}
                onChange={(e) => setNewUserEmail(e.target.value)}
                placeholder="Email"
                type="email"
                required
                className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm focus:border-brand-magenta focus:outline-none"
              />
              <input
                value={newUserPassword}
                onChange={(e) => setNewUserPassword(e.target.value)}
                placeholder="Temporary password (min 8 characters)"
                type="password"
                required
                className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm focus:border-brand-magenta focus:outline-none"
              />
              <select
                value={newUserRole}
                onChange={(e) =>
                  setNewUserRole(e.target.value as 'partner' | 'rider' | 'customer')
                }
                aria-label="New user role"
                className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm focus:border-brand-magenta focus:outline-none"
              >
                <option value="partner">Partner (restaurant owner)</option>
                <option value="rider">Rider</option>
                <option value="customer">Customer</option>
              </select>
              <button
                type="submit"
                className="rounded-full bg-brand-magenta px-5 py-2.5 text-xs font-bold text-on-brand-magenta cursor-pointer"
              >
                Create Account
              </button>
            </form>

            <h3 className="mt-6 font-headline text-sm font-extrabold text-light-on-surface">
              Assign Rider to Order
            </h3>
            <form onSubmit={handleAssignRider} className="mt-3 space-y-3">
              <select
                value={assignOrderId}
                onChange={(e) => setAssignOrderId(e.target.value)}
                aria-label="Order to assign"
                className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm focus:border-brand-magenta focus:outline-none"
              >
                <option value="">Select active order…</option>
                {orders
                  .filter((o) => o.status !== 'delivered' && o.status !== 'declined')
                  .map((o) => (
                    <option key={o.id} value={o.id}>
                      #{o.id} · {o.restaurantName} · {o.status}
                      {o.riderName ? ` · ${o.riderName}` : ''}
                    </option>
                  ))}
              </select>
              <select
                value={assignRiderId}
                onChange={(e) => setAssignRiderId(e.target.value)}
                aria-label="Rider to assign"
                className="w-full rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3.5 py-2.5 text-sm focus:border-brand-magenta focus:outline-none"
              >
                <option value="">Select rider…</option>
                {managedUsers
                  .filter((u) => u.role === 'rider')
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.displayName} ({u.email})
                    </option>
                  ))}
              </select>
              <button
                type="submit"
                className="rounded-full bg-brand-magenta px-5 py-2.5 text-xs font-bold text-on-brand-magenta cursor-pointer"
              >
                Assign Rider
              </button>
            </form>
            {peopleFeedback && (
              <p className="mt-4 rounded-xl bg-light-secondary-container px-4 py-2.5 text-xs font-semibold text-brand-magenta">
                {peopleFeedback}
              </p>
            )}
          </section>

          <section className="overflow-hidden rounded-2xl border border-light-outline-variant bg-light-surface shadow-sm">
            <div className="border-b border-light-outline-variant px-5 py-4">
              <h2 className="font-headline text-base font-extrabold text-light-on-surface">
                All Accounts ({managedUsers.length})
              </h2>
            </div>
            <div className="divide-y divide-light-outline-variant">
              {managedUsers.length === 0 && (
                <p className="px-5 py-6 text-sm text-light-on-surface-variant">
                  No server accounts loaded yet.
                </p>
              )}
              {managedUsers.map((u) => (
                <div key={u.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-light-on-surface">
                      {u.displayName}
                    </p>
                    <p className="truncate text-xs text-light-on-surface-variant">{u.email}</p>
                  </div>
                  {u.role === 'admin' ? (
                    <span className="rounded-full bg-light-secondary-container px-3 py-1 text-xs font-bold text-brand-magenta">
                      admin
                    </span>
                  ) : (
                    <select
                      value={u.role}
                      onChange={(e) => void handleChangeRole(u.id, e.target.value)}
                      aria-label={`Role for ${u.email}`}
                      className="rounded-full border border-light-outline-variant px-3 py-1 text-xs font-bold focus:outline-none cursor-pointer"
                    >
                      <option value="customer">customer</option>
                      <option value="partner">partner</option>
                      <option value="rider">rider</option>
                    </select>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 5: Riders & Other Operations */}
      {activeTab === 'other' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <section className="overflow-hidden rounded-2xl border border-light-outline-variant bg-light-surface shadow-sm lg:col-span-2">
            <div className="flex items-center justify-between border-b border-light-outline-variant px-5 py-4">
              <div className="flex items-center gap-2">
                <Bike className="h-5 w-5 text-brand-magenta" />
                <h2 className="font-headline text-base font-extrabold text-light-on-surface">
                  {ACTIVE_MARKET.defaultCity} Delivery Riders Roster
                </h2>
              </div>
              <span className="rounded-full bg-light-secondary-container px-2.5 py-0.5 text-xs font-bold text-brand-magenta">
                {VEHARI_RIDERS.length} Riders
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-xs">
                <thead className="bg-light-surface-container-low text-[11px] uppercase tracking-wider text-light-on-surface-variant">
                  <tr>
                    <th className="px-5 py-3">Rider</th>
                    <th className="px-4 py-3">Zone</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Completed</th>
                    <th className="px-5 py-3 text-right">Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {VEHARI_RIDERS.map((rider) => (
                    <tr key={rider.id}>
                      <td className="px-5 py-3">
                        <p className="font-bold text-light-on-surface">{rider.name}</p>
                        <p className="text-[11px] text-light-on-surface-variant">{rider.phone}</p>
                      </td>
                      <td className="px-4 py-3 text-light-on-surface">{rider.zone}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            rider.status === 'Active'
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200'
                              : rider.status === 'On Delivery'
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200'
                              : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {rider.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold tabular-nums">
                        {rider.completed}
                      </td>
                      <td className="px-5 py-3 text-right font-mono font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                        ★ {rider.rating.toFixed(1)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-4">
            <article className="rounded-2xl border border-light-outline-variant bg-light-surface p-5 shadow-sm">
              <h3 className="font-headline text-base font-extrabold text-light-on-surface">
                Active Promo Codes
              </h3>
              <ul className="mt-3 space-y-2.5 text-xs">
                {Object.values(PROMO_RULES).map((promo) => (
                  <li
                    key={promo.code}
                    className="rounded-xl border border-light-outline-variant bg-light-surface-container-low p-3"
                  >
                    <p className="font-mono font-extrabold text-brand-magenta">{promo.code}</p>
                    <p className="mt-0.5 text-light-on-surface-variant">{promo.description}</p>
                    <p className="mt-1 text-[11px] font-semibold text-light-on-surface">
                      Min order: {formatPKR(promo.minOrder)}
                    </p>
                  </li>
                ))}
              </ul>
            </article>

            <article className="rounded-2xl border border-light-outline-variant bg-light-surface p-5 shadow-sm">
              <h3 className="font-headline text-base font-extrabold text-light-on-surface">
                Support &amp; Dispatch Contact
              </h3>
              <div className="mt-3 space-y-1.5 text-xs text-light-on-surface-variant">
                <p>
                  <strong className="text-light-on-surface">Admin Email:</strong>{' '}
                  {BRAND_CONFIG.adminEmail}
                </p>
                <p>
                  <strong className="text-light-on-surface">WhatsApp:</strong>{' '}
                  {BRAND_CONFIG.supportPhone}
                </p>
                <p>
                  <strong className="text-light-on-surface">Support Email:</strong>{' '}
                  {BRAND_CONFIG.supportEmail}
                </p>
                <p>
                  <strong className="text-light-on-surface">Service City:</strong> {ACTIVE_MARKET.defaultCity}, {ACTIVE_MARKET.countryName}
                </p>
              </div>
            </article>
          </section>
        </div>
      )}
    </main>
  );
}

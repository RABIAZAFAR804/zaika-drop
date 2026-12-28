import { useEffect, useState } from 'react';
import { Loader2, ShoppingBag } from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthModal } from './components/AuthModal';
import { BottomNav } from './components/BottomNav';
import { CartDrawer } from './components/CartDrawer';
import { CustomizeModal } from './components/CustomizeModal';
import { Footer } from './components/Footer';
import { HomeDiscovery } from './components/HomeDiscovery';
import { LiveOrderTracking } from './components/LiveOrderTracking';
import { PartnerDashboard } from './components/PartnerDashboard';
import { RiderDashboard } from './components/RiderDashboard';
import { RestaurantMenu } from './components/RestaurantMenu';
import { SupportWidget } from './components/SupportWidget';
import { TopNavbar } from './components/TopNavbar';
import { BRAND_CONFIG } from './config/brand';
import { ACTIVE_MARKET } from './config/markets';
import { useAuth } from './contexts/AuthContext';
import {
  INITIAL_CHAT_MESSAGES,
  INITIAL_ORDERS,
  INITIAL_RESTAURANTS,
  PROMO_RULES,
  formatPKR,
} from './data/seed';
import {
  CartItem,
  ChatMessage,
  CityFilter,
  CuisineId,
  FlashDeal,
  MealTimeId,
  MenuItem,
  Order,
  OrderMode,
  OrderStatus,
  PaymentMethod,
  Restaurant,
  Screen,
} from './types/app';

const STORAGE_KEY = 'zaikadrop_v3_official';

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  confirmed: 'preparing',
  preparing: 'picked_up',
  picked_up: 'delivered',
};

interface PersistedState {
  restaurants: Restaurant[];
  favorites: string[];
  cart: CartItem[];
  orders: Order[];
  messages: ChatMessage[];
  selectedCity: CityFilter;
  kitchenOpen: boolean;
  promoCode: string;
  commissionRate: number;
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      return {
        restaurants:
          Array.isArray(parsed.restaurants) && parsed.restaurants.length > 0
            ? parsed.restaurants
            : INITIAL_RESTAURANTS,
        favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
        cart: Array.isArray(parsed.cart) ? parsed.cart : [],
        orders:
          Array.isArray(parsed.orders) && parsed.orders.length > 0
            ? parsed.orders
            : INITIAL_ORDERS,
        messages: Array.isArray(parsed.messages) ? parsed.messages : INITIAL_CHAT_MESSAGES,
        selectedCity: BRAND_CONFIG.defaultCity,
        kitchenOpen: typeof parsed.kitchenOpen === 'boolean' ? parsed.kitchenOpen : true,
        promoCode: typeof parsed.promoCode === 'string' ? parsed.promoCode : '',
        commissionRate:
          typeof parsed.commissionRate === 'number'
            ? parsed.commissionRate
            : BRAND_CONFIG.defaultCommissionRate,
      };
    }
  } catch {
    // ignore corrupt storage
  }
  return {
    restaurants: INITIAL_RESTAURANTS,
    favorites: [],
    cart: [],
    orders: INITIAL_ORDERS,
    messages: INITIAL_CHAT_MESSAGES,
    selectedCity: BRAND_CONFIG.defaultCity,
    kitchenOpen: true,
    promoCode: '',
    commissionRate: BRAND_CONFIG.defaultCommissionRate,
  };
}

function formatClock(date: Date): string {
  return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export default function App() {
  const { user, token, authReady } = useAuth();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [initial] = useState<PersistedState>(() => loadState());

  const [screen, setScreen] = useState<Screen>('home');
  const [orderMode, setOrderMode] = useState<OrderMode>('delivery');
  const [selectedCity, setSelectedCity] = useState<CityFilter>(initial.selectedCity);
  const [selectedCuisine, setSelectedCuisine] = useState<CuisineId>('all');
  const [selectedMealTime, setSelectedMealTime] = useState<MealTimeId>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [restaurants, setRestaurants] = useState<Restaurant[]>(initial.restaurants);
  const [favorites, setFavorites] = useState<string[]>(initial.favorites);
  const [cart, setCart] = useState<CartItem[]>(initial.cart);
  const [orders, setOrders] = useState<Order[]>(initial.orders);
  const [messages, setMessages] = useState<ChatMessage[]>(initial.messages);
  const [kitchenOpen, setKitchenOpen] = useState<boolean>(initial.kitchenOpen);
  const [promoCode, setPromoCode] = useState<string>(initial.promoCode);
  const [commissionRate, setCommissionRate] = useState<number>(initial.commissionRate);

  const isAdmin = Boolean(
    user &&
      (user.role === 'admin' ||
        user.email.toLowerCase() === BRAND_CONFIG.adminEmail.toLowerCase())
  );
  const isPartner = user?.role === 'partner';
  const isRider = user?.role === 'rider';

  const [activeRestaurantId, setActiveRestaurantId] = useState<string>(
    initial.restaurants[0]?.id ?? 'al-rehmat-biryani'
  );
  const [modalTarget, setModalTarget] = useState<{
    restaurant: Restaurant;
    dish: MenuItem;
  } | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<string>(
    initial.orders[0]?.id ?? 'ZD-4821'
  );
  const [toast, setToast] = useState<string | null>(null);

  // Persist to localStorage
  useEffect(() => {
    try {
      const payload: PersistedState = {
        restaurants,
        favorites,
        cart,
        orders,
        messages,
        selectedCity,
        kitchenOpen,
        promoCode,
        commissionRate,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [
    restaurants,
    favorites,
    cart,
    orders,
    messages,
    selectedCity,
    kitchenOpen,
    promoCode,
    commissionRate,
  ]);

  // Fetch server-published restaurants from Neon PostgreSQL / Express API
  useEffect(() => {
    let active = true;
    void fetch('/api/restaurants')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { restaurants?: Restaurant[] } | null) => {
        if (!active || !data?.restaurants || data.restaurants.length === 0) return;
        setRestaurants((prev) => {
          const byId = new Map<string, Restaurant>();
          data.restaurants!.forEach((r) => byId.set(r.id, r));
          prev.forEach((r) => {
            if (!byId.has(r.id)) byId.set(r.id, r);
          });
          return Array.from(byId.values());
        });
      })
      .catch(() => {
        // Keep local catalog usable smoothly
      });
    return () => {
      active = false;
    };
  }, []);

  // Fetch signed-in user's (or admin's) orders from Neon PostgreSQL / Express API
  useEffect(() => {
    if (!user || !token) return;
    let active = true;
    void fetch('/api/orders', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { orders?: Order[] } | null) => {
        if (!active || !data?.orders || data.orders.length === 0) return;
        setOrders((prev) => {
          const byId = new Map<string, Order>();
          data.orders!.forEach((o) => byId.set(o.id, o));
          prev.forEach((o) => {
            if (!byId.has(o.id)) byId.set(o.id, o);
          });
          return Array.from(byId.values()).sort(
            (a, b) => (b.placedTimestamp ?? 0) - (a.placedTimestamp ?? 0)
          );
        });
      })
      .catch(() => {
        // Keep local orders visible seamlessly
      });
    return () => {
      active = false;
    };
  }, [user, token]);

  // Partner/rider accounts land on their own dashboard after sign-in.
  const [routedUserId, setRoutedUserId] = useState<string | null>(null);
  useEffect(() => {
    if (!user || routedUserId === user.id) return;
    setRoutedUserId(user.id);
    if (user.role === 'partner') setScreen('partner');
    else if (user.role === 'rider') setScreen('rider');
  }, [user, routedUserId]);

  // Toast auto-dismiss
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Automatic live order progression stepper every 5s for active demo orders
  useEffect(() => {
    const activeAutoOrder = orders.find(
      (o) =>
        o.autoProgress &&
        (o.status === 'confirmed' || o.status === 'preparing' || o.status === 'picked_up')
    );
    if (!activeAutoOrder) return;

    const timer = window.setTimeout(() => {
      const next = NEXT_STATUS[activeAutoOrder.status];
      if (!next) return;
      setOrders((prev) =>
        prev.map((o) =>
          o.id === activeAutoOrder.id
            ? {
                ...o,
                status: next,
                etaMinutes:
                  next === 'preparing'
                    ? 18
                    : next === 'picked_up'
                    ? 9
                    : next === 'delivered'
                    ? 0
                    : o.etaMinutes,
                autoProgress: next !== 'delivered',
              }
            : o
        )
      );
    }, 5000);

    return () => window.clearTimeout(timer);
  }, [orders]);

  const showToast = (msg: string) => setToast(msg);

  const navigate = (next: Screen) => {
    setScreen(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeRestaurant =
    restaurants.find((r) => r.id === activeRestaurantId) ?? restaurants[0] ?? null;

  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  const activeOrderCount = orders.filter(
    (o) => o.status === 'confirmed' || o.status === 'preparing' || o.status === 'picked_up'
  ).length;

  const handleSelectRestaurant = (restaurantId: string) => {
    setActiveRestaurantId(restaurantId);
    navigate('menu');
  };

  const handleToggleFavorite = (restaurantId: string) => {
    setFavorites((prev) => {
      const exists = prev.includes(restaurantId);
      showToast(exists ? 'Removed from favorites' : 'Saved to favorites');
      return exists ? prev.filter((id) => id !== restaurantId) : [...prev, restaurantId];
    });
  };

  const handleShareRestaurant = async (restaurant: Restaurant) => {
    const text = `Check out ${restaurant.name} in ${restaurant.city} on ${BRAND_CONFIG.name}!`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        showToast('Restaurant link copied!');
      } else {
        showToast(text);
      }
    } catch {
      showToast(text);
    }
  };

  const handleApplyPromoBanner = (code: string) => {
    if (PROMO_RULES[code]) {
      setPromoCode(code);
      showToast(`${code} applied to your cart!`);
    }
  };

  const handleAddToCart = (newItem: CartItem) => {
    setCart((prev) => {
      const currentRestId = prev[0]?.restaurantId;
      if (currentRestId && currentRestId !== newItem.restaurantId) {
        showToast(`Cart switched to ${newItem.restaurantName}`);
        return [newItem];
      }
      const existing = prev.find((i) => i.id === newItem.id);
      if (existing) {
        showToast(`Updated ${newItem.name} quantity`);
        return prev.map((i) => (i.id === newItem.id ? { ...i, qty: i.qty + newItem.qty } : i));
      }
      showToast(`Added ${newItem.name} to cart`);
      return [...prev, newItem];
    });
  };

  const handleUpdateCartQty = (cartItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => (item.id === cartItemId ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const handleRemoveCartItem = (cartItemId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== cartItemId));
    showToast('Removed from cart');
  };

  const handlePlaceOrder = async (payload: {
    customerName: string;
    customerPhone: string;
    address: string;
    paymentMethod: PaymentMethod;
    deliveryFee: number;
    discount: number;
    promoCode?: string;
  }) => {
    if (cart.length === 0) return;
    if (!user || !token) {
      setCartOpen(false);
      setAuthModalOpen(true);
      showToast('Order place karne ke liye pehle sign in karein');
      return;
    }
    const now = new Date();
    const rest = restaurants.find((r) => r.id === cart[0].restaurantId);
    const etaMinutes = orderMode === 'pickup' ? 15 : rest?.deliveryMinutes ?? 25;
    const etaDate = new Date(now.getTime() + etaMinutes * 60000);
    const newId = `ZD-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

    const newOrder: Order = {
      id: newId,
      restaurantId: cart[0].restaurantId,
      restaurantName: cart[0].restaurantName,
      city: rest?.city ?? BRAND_CONFIG.defaultCity,
      customerName: payload.customerName,
      customerPhone: payload.customerPhone,
      address: payload.address,
      orderMode,
      status: 'confirmed',
      placedAt: formatClock(now),
      placedTimestamp: now.getTime(),
      etaMinutes,
      etaClock: formatClock(etaDate),
      items: cart.map((item) => ({
        menuItemId: item.menuItemId,
        name: item.name,
        image: item.image,
        qty: item.qty,
        unitPrice: item.unitPrice,
        lineTotal: item.unitPrice * item.qty,
        sizeLabel: item.sizeLabel,
        addonLabels: item.addonLabels,
        notes: item.notes,
      })),
      subtotal: cartSubtotal,
      deliveryFee: payload.deliveryFee,
      discount: payload.discount,
      total: Math.max(0, cartSubtotal + payload.deliveryFee - payload.discount),
      paymentMethod: payload.paymentMethod,
      promoCode: payload.promoCode,
      // Real orders only move when the restaurant/admin updates the status;
      // they must not auto-progress like demo orders.
      autoProgress: false,
    };

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newOrder),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error || 'Order could not be saved. Please try again.');
      }
    } catch (err) {
      // Keep the cart intact so the customer can retry instead of showing a
      // fake confirmation for an order the server never received.
      showToast(err instanceof Error ? err.message : 'Order could not be saved. Please try again.');
      return;
    }

    // Card orders continue to Stripe Checkout when the owner configured it.
    if (payload.paymentMethod === 'Card') {
      try {
        const payRes = await fetch(`/api/orders/${encodeURIComponent(newId)}/stripe-checkout`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ currency: ACTIVE_MARKET.currencyCode }),
        });
        const payData = (await payRes.json().catch(() => null)) as {
          url?: string;
          error?: string;
        } | null;
        if (payRes.ok && payData?.url) {
          window.location.href = payData.url;
          return;
        }
        showToast(payData?.error || 'Card checkout unavailable; order saved as unpaid.');
      } catch {
        showToast('Card checkout unavailable; order saved as unpaid.');
      }
    }

    setOrders((prev) => [newOrder, ...prev]);
    setSelectedOrderId(newId);
    setCart([]);
    setPromoCode('');
    setCartOpen(false);
    showToast(`Order #${newId} confirmed!`);
    navigate('tracking');
  };

  const handleReorder = (order: Order) => {
    const rest = restaurants.find((r) => r.id === order.restaurantId);
    const fallbackImg = rest?.coverImage ?? '';
    const reorderedItems: CartItem[] = order.items.map((item, idx) => ({
      id: `reorder-${order.id}-${idx}-${Date.now()}`,
      restaurantId: order.restaurantId,
      restaurantName: order.restaurantName,
      menuItemId: item.menuItemId ?? `item-${idx}`,
      name: item.name,
      image: item.image || fallbackImg,
      unitPrice: item.unitPrice,
      qty: item.qty,
      sizeLabel: item.sizeLabel ?? 'Regular',
      addonLabels: item.addonLabels ?? [],
      notes: item.notes,
    }));
    setCart(reorderedItems);
    setCartOpen(true);
    showToast(`Added items from #${order.id} to cart`);
  };

  const handleUpdateOrderStatus = (orderId: string, status: OrderStatus) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status,
              etaMinutes:
                status === 'preparing'
                  ? 18
                  : status === 'picked_up'
                  ? 9
                  : status === 'delivered'
                  ? 0
                  : o.etaMinutes,
              autoProgress: false,
            }
          : o
      )
    );
    showToast(`Order #${orderId} updated`);

    if (token && (isAdmin || isPartner || isRider)) {
      void fetch(`/api/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      }).catch(() => {
        // local state updated
      });
    }
  };

  const handleToggleAutoProgress = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, autoProgress: !o.autoProgress } : o))
    );
  };

  const handleAdvanceOrder = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== orderId) return o;
        const next = NEXT_STATUS[o.status];
        if (!next) return o;
        return {
          ...o,
          status: next,
          etaMinutes: next === 'preparing' ? 18 : next === 'picked_up' ? 9 : 0,
          autoProgress: next !== 'delivered',
        };
      })
    );
  };

  const handleSendMessage = (orderId: string, text: string) => {
    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      orderId,
      sender: 'customer',
      text,
      time: formatClock(new Date()),
    };
    setMessages((prev) => [...prev, userMsg]);
    window.setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-rider-${Date.now()}`,
          orderId,
          sender: 'rider',
          text: 'Got it, thanks! I am on my way.',
          time: formatClock(new Date()),
        },
      ]);
    }, 800);
  };

  const handleAddRestaurant = (newRestaurant: Restaurant) => {
    if (isPartner && user) newRestaurant = { ...newRestaurant, ownerId: user.id };
    setRestaurants((prev) => [newRestaurant, ...prev]);
    showToast(`${newRestaurant.name} published to Home!`);

    if (token && (isAdmin || isPartner)) {
      void fetch('/api/restaurants', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newRestaurant),
      }).catch(() => {
        // local state updated
      });
    }
  };

  const handleDeleteRestaurant = (restaurantId: string) => {
    setRestaurants((prev) => prev.filter((r) => r.id !== restaurantId));
    showToast('Store removed from listings');

    if (token && isAdmin) {
      void fetch(`/api/restaurants/${encodeURIComponent(restaurantId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {
        // local state updated
      });
    }
  };

  const handleAddDish = (restaurantId: string, dish: MenuItem) => {
    const existing = restaurants.find((r) => r.id === restaurantId);
    const updatedRestaurant = existing ? { ...existing, items: [dish, ...existing.items] } : null;
    setRestaurants((prev) =>
      prev.map((r) => (r.id === restaurantId ? { ...r, items: [dish, ...r.items] } : r))
    );
    showToast(`${dish.name} added to menu!`);

    if (token && isAdmin && updatedRestaurant) {
      void fetch('/api/restaurants', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(updatedRestaurant),
      }).catch(() => {
        // local state updated
      });
    }
  };

  const handleQuickAddDeal = (deal: FlashDeal) => {
    const newItem: CartItem = {
      id: `deal-${deal.id}`,
      restaurantId: deal.restaurantId,
      restaurantName: deal.restaurantName,
      menuItemId: deal.dishId,
      name: deal.title,
      image: deal.image,
      unitPrice: deal.dealPrice,
      qty: 1,
      sizeLabel: 'Flash Deal Combo',
      addonLabels: [],
    };
    handleAddToCart(newItem);
  };

  const handleJumpHotDeals = () => {
    setScreen('home');
    window.setTimeout(() => {
      const el = document.getElementById('hot-deals');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleRateOrder = (
    orderId: string,
    riderRating: number,
    storeRating: number,
    comment?: string
  ) => {
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, riderRating, storeRating, ratingComment: comment } : o
      )
    );
    showToast('Thanks for rating your delivery!');
  };

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-light-background text-light-on-background">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-brand-magenta" />
          <p className="text-sm font-medium text-light-on-surface-variant">
            Loading {BRAND_CONFIG.name}...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-light-background text-light-on-background">
      <TopNavbar
        screen={screen}
        isAdmin={isAdmin}
        cartCount={cartCount}
        activeOrderCount={activeOrderCount}
        onNavigate={navigate}
        onJumpHotDeals={handleJumpHotDeals}
        onOpenCart={() => setCartOpen(true)}
        onOpenLogin={() => setAuthModalOpen(true)}
      />

      {/* Main Content Wrapper — WhatsApp button stays docked strictly above Footer */}
      <div className="relative flex flex-1 flex-col">
        {screen === 'home' && (
          <HomeDiscovery
            restaurants={restaurants}
            selectedCity={selectedCity}
            orderMode={orderMode}
            selectedCuisine={selectedCuisine}
            selectedMealTime={selectedMealTime}
            searchQuery={searchQuery}
            appliedPromoCode={promoCode}
            isAdmin={isAdmin}
            onCityChange={setSelectedCity}
            onOrderModeChange={setOrderMode}
            onCuisineChange={setSelectedCuisine}
            onMealTimeChange={setSelectedMealTime}
            onSearchChange={setSearchQuery}
            onSelectRestaurant={handleSelectRestaurant}
            onQuickCustomize={(rest, dish) => setModalTarget({ restaurant: rest, dish })}
            onQuickAddDeal={handleQuickAddDeal}
            onApplyPromoBanner={handleApplyPromoBanner}
            onOpenPartner={() => navigate('partner')}
            onOpenAdmin={() => navigate('admin')}
            onOpenSupport={() => setSupportOpen(true)}
          />
        )}

        {screen === 'menu' && activeRestaurant && (
          <RestaurantMenu
            restaurant={activeRestaurant}
            isFavorite={favorites.includes(activeRestaurant.id)}
            orderMode={orderMode}
            onBack={() => navigate('home')}
            onToggleFavorite={handleToggleFavorite}
            onShare={handleShareRestaurant}
            onSelectDish={(dish) => setModalTarget({ restaurant: activeRestaurant, dish })}
          />
        )}

        {screen === 'tracking' && (
          <LiveOrderTracking
            orders={orders}
            selectedOrderId={selectedOrderId}
            messages={messages}
            onSelectOrder={setSelectedOrderId}
            onSendMessage={handleSendMessage}
            onReorder={handleReorder}
            onToggleAutoProgress={handleToggleAutoProgress}
            onAdvanceOrder={handleAdvanceOrder}
            onRateOrder={handleRateOrder}
            onBack={() => navigate('home')}
            onExploreHome={() => navigate('home')}
            authToken={token}
          />
        )}

        {screen === 'partner' && (
          <PartnerDashboard
            restaurants={
              isPartner && user
                ? restaurants.filter((r) => r.ownerId === user.id)
                : restaurants
            }
            orders={
              isPartner && user
                ? orders.filter((o) =>
                    restaurants.some((r) => r.id === o.restaurantId && r.ownerId === user.id)
                  )
                : orders
            }
            kitchenOpen={kitchenOpen}
            onToggleKitchen={() => {
              setKitchenOpen((prev) => {
                showToast(!prev ? 'Kitchen is now accepting orders' : 'Kitchen paused');
                return !prev;
              });
            }}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onTrackOrder={(id) => {
              setSelectedOrderId(id);
              navigate('tracking');
            }}
            onAddRestaurant={handleAddRestaurant}
            onAddDish={handleAddDish}
          />
        )}

        {screen === 'rider' && (
          <RiderDashboard
            orders={isRider && user ? orders.filter((o) => o.riderId === user.id) : []}
            authToken={token}
            isRider={isRider}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onLocationShared={(orderId, location) =>
              setOrders((prev) =>
                prev.map((o) => (o.id === orderId ? { ...o, riderLocation: location } : o))
              )
            }
          />
        )}

        {screen === 'admin' && (
          <AdminDashboard
            isAdmin={isAdmin}
            restaurants={restaurants}
            orders={orders}
            commissionRate={commissionRate}
            kitchenOpen={kitchenOpen}
            onCommissionRateChange={setCommissionRate}
            onToggleKitchen={() => {
              setKitchenOpen((prev) => {
                showToast(!prev ? 'Platform is now accepting orders' : 'Platform orders paused');
                return !prev;
              });
            }}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onTrackOrder={(id) => {
              setSelectedOrderId(id);
              navigate('tracking');
            }}
            onAddRestaurant={handleAddRestaurant}
            onDeleteRestaurant={handleDeleteRestaurant}
            onAddDish={handleAddDish}
            onBack={() => navigate('home')}
          />
        )}

      </div>

      <Footer
        onNavigate={navigate}
        onOpenSupport={() => setSupportOpen(true)}
      />

      {/* Floating Cart Button (positioned neatly above support pill when active) */}
      {cartCount > 0 && !cartOpen && !supportOpen && (
        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="fixed bottom-[126px] right-4 z-30 inline-flex items-center gap-2 rounded-full bg-brand-magenta px-4 py-2.5 text-xs font-semibold text-on-brand-magenta shadow-xl transition-transform hover:scale-[1.02] hover:bg-brand-strong sm:px-5 sm:py-3 sm:text-sm md:bottom-[68px] md:right-5 cursor-pointer"
        >
          <span className="relative inline-flex items-center">
            <ShoppingBag className="h-4 w-4" strokeWidth={2.2} />
            <span className="absolute -right-2 -top-2 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold text-brand-magenta tabular-nums">
              {cartCount}
            </span>
          </span>
          <span>View Cart</span>
          <span className="font-mono text-xs font-semibold tabular-nums">
            {formatPKR(cartSubtotal)}
          </span>
        </button>
      )}

      {!cartOpen && <SupportWidget open={supportOpen} onToggle={setSupportOpen} />}

      <BottomNav
        screen={screen}
        isAdmin={isAdmin}
        userRole={user?.role}
        activeOrderCount={activeOrderCount}
        onNavigate={navigate}
      />

      <CustomizeModal
        dish={modalTarget?.dish ?? null}
        restaurant={modalTarget?.restaurant ?? null}
        onClose={() => setModalTarget(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        open={cartOpen}
        cart={cart}
        restaurants={restaurants}
        orderMode={orderMode}
        selectedCity={selectedCity}
        promoCode={promoCode}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => {
          setCart([]);
          showToast('Cart cleared');
        }}
        onPromoChange={setPromoCode}
        onPlaceOrder={handlePlaceOrder}
        onBrowseHome={() => navigate('home')}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 top-20 z-50 max-w-[90vw] -translate-x-1/2 truncate rounded-full bg-light-inverse-surface px-4 py-2.5 text-xs font-semibold text-light-inverse-on-surface shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

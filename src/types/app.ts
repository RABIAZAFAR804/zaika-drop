export type Screen = 'home' | 'menu' | 'tracking' | 'partner' | 'admin' | 'rider';

export type UserRole = 'admin' | 'customer' | 'partner' | 'rider';

export type PaymentStatus = 'unpaid' | 'pending' | 'paid' | 'failed';

export interface RiderLocation {
  lat: number;
  lng: number;
  accuracy?: number;
  updatedAt: string;
}

export type OrderMode = 'delivery' | 'pickup';

/** City name in the active market (see src/config/markets.ts). */
export type City = string;

export type CityFilter = string;

export type CuisineId =
  | 'all'
  | 'biryani_desi'
  | 'fast_food'
  | 'pizza'
  | 'grocery'
  | 'fresh_produce'
  | 'sweets_bakery'
  | 'medicines';

export type MealTimeId = 'all' | 'breakfast' | 'lunch' | 'chai_snacks' | 'midnight';

export type MenuCategory = 'Popular' | 'Main Course' | 'Deals' | 'Sides & Drinks' | 'Desserts' | 'Essentials';

export interface SizeOption {
  id: string;
  label: string;
  extraPrice: number;
}

export interface AddonOption {
  id: string;
  label: string;
  price: number;
}

export interface MenuItem {
  id: string;
  restaurantId: string;
  name: string;
  description: string;
  price: number;
  originalPrice?: number;
  image: string;
  category: MenuCategory;
  badge?: string;
  mealTimes?: Exclude<MealTimeId, 'all'>[];
  sizes: SizeOption[];
  addons: AddonOption[];
}

export interface Restaurant {
  id: string;
  /** Partner user id that owns this restaurant (set server-side). */
  ownerId?: string | null;
  name: string;
  city: City;
  cuisines: Exclude<CuisineId, 'all'>[];
  cuisineLabel: string;
  mealTimes?: Exclude<MealTimeId, 'all'>[];
  address: string;
  rating: number;
  reviewCount: string;
  deliveryTime: string;
  deliveryMinutes: number;
  deliveryFee: number;
  minOrder: number;
  openingHours: string;
  promoLabel?: string;
  coverImage: string;
  items: MenuItem[];
}

export interface FlashDeal {
  id: string;
  restaurantId: string;
  restaurantName: string;
  dishId: string;
  title: string;
  subtitle: string;
  image: string;
  originalPrice: number;
  dealPrice: number;
  discountBadge: string;
  city: City;
  mealTimes: Exclude<MealTimeId, 'all'>[];
}

export interface SavedAddress {
  id: 'home' | 'office' | 'custom';
  label: string;
  detail: string;
}

export interface CartItem {
  id: string;
  restaurantId: string;
  restaurantName: string;
  menuItemId: string;
  name: string;
  image: string;
  unitPrice: number;
  qty: number;
  sizeLabel: string;
  addonLabels: string[];
  notes?: string;
}

export type OrderStatus =
  | 'confirmed'
  | 'preparing'
  | 'picked_up'
  | 'delivered'
  | 'declined';

/** Known PK methods + any market-defined method id (markets.ts). */
export type PaymentMethod =
  | 'Cash on Delivery'
  | 'JazzCash'
  | 'EasyPaisa'
  | 'Raast'
  | 'Card'
  | (string & {});

export interface OrderItemSummary {
  menuItemId?: string;
  name: string;
  image?: string;
  qty: number;
  unitPrice: number;
  lineTotal: number;
  sizeLabel?: string;
  addonLabels?: string[];
  notes?: string;
}

export interface Order {
  id: string;
  restaurantId: string;
  restaurantName: string;
  city: City;
  customerName: string;
  customerPhone: string;
  address: string;
  orderMode: OrderMode;
  status: OrderStatus;
  placedAt: string;
  placedTimestamp: number;
  etaMinutes: number;
  etaClock: string;
  items: OrderItemSummary[];
  subtotal: number;
  deliveryFee: number;
  discount: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus?: PaymentStatus;
  stripeSessionId?: string;
  riderId?: string;
  riderEmail?: string;
  riderName?: string;
  riderLocation?: RiderLocation;
  promoCode?: string;
  autoProgress?: boolean;
  riderRating?: number;
  storeRating?: number;
  ratingComment?: string;
}

export interface ChatMessage {
  id: string;
  orderId: string;
  sender: 'customer' | 'rider';
  text: string;
  time: string;
}

export interface PromoBanner {
  id: string;
  badge: string;
  code: string;
  title: string;
  subtitle: string;
  variant: 'forest' | 'deep';
  icon: 'offer' | 'delivery';
}

export interface PromoRule {
  code: string;
  description: string;
  discountType: 'percent' | 'flat' | 'free_delivery';
  value: number;
  minOrder: number;
}

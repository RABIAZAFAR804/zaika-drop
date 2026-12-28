/**
 * i18n foundation (Phase 1): key UI labels in English, Urdu and Arabic.
 *
 * Language resolution: localStorage `zaikadrop-language` >
 * VITE_LANGUAGE > the active market's defaultLanguage > 'en'.
 * Urdu/Arabic set <html dir="rtl"> via applyDocumentLanguage().
 *
 * Phase 2 expanded coverage to home headings, cart/checkout, tracking,
 * login and footer main labels, plus the rider panel. Deep admin/partner
 * dashboard copy and catalog content (dish/store names) remain in the
 * buyer's catalog language.
 */
import { ACTIVE_MARKET, type LanguageCode } from '../config/markets';

export type { LanguageCode };

const en = {
  hotDeals: 'Hot Deals',
  myOrders: 'My Orders',
  adminPanel: 'Admin Panel',
  signIn: 'Sign In',
  signOut: 'Sign Out',
  cart: 'Cart',
  registerStore: 'Register a Store',
  foodGroceryCare: 'Food · Grocery · Care',
  checkout: 'Checkout',
  placeOrder: 'Place Order',
  subtotal: 'Subtotal',
  deliveryFee: 'Delivery Fee',
  discount: 'Discount',
  total: 'Total',
  free: 'Free',
  searchPlaceholder: 'Search restaurants, dishes, groceries…',
  home: 'Home',
  orders: 'Orders',
  partner: 'Partner',
  admin: 'Admin',
  riderPanel: 'Rider Panel',
  activeDeliveries: 'active deliveries',
  delivered: 'delivered',
  noAssignedOrders: 'No orders assigned to you yet. Admin will assign deliveries here.',
  markPickedUp: 'Mark Picked Up',
  markDelivered: 'Mark Delivered',
  shareLiveLocation: 'Share Live Location',
  stopSharingLocation: 'Stop Sharing Location',
  liveLocation: 'Live rider location',
  simulatedTracking: 'Simulated tracking (rider has not shared live location yet)',
  lastUpdated: 'Last updated',
  viewOnMap: 'View on map',
  delivery: 'Delivery',
  pickup: 'Pickup',
  viewAllCategories: 'View All Categories',
  hotDealsFlash: 'Hot Deals & Flash Offers',
  mealTimeCravings: 'Meal-Time Cravings',
  popularStoresIn: 'Popular Restaurants & Stores in',
  partnerWithUs: 'Partner With Us & Explore Stores',
  growWithUs: 'Grow With Us',
  becomePartner: 'Become a Partner Restaurant',
  rideWithUs: 'Ride with Us',
  deliveringIn: 'Delivering in',
  openOnPhone: 'Open On Your Phone',
  liveOrderTracking: 'Live Order Tracking',
  orderStatus: 'Order Status',
  orderReceipt: 'Order Receipt',
  rateRiderStore: 'Rate Rider & Store',
  noOrdersYet: 'No orders yet',
  browseRestaurants: 'Browse Restaurants',
  paymentMethod: 'Payment Method',
  contactInformation: 'Contact Information',
  deliveryAddress: 'Delivery Address',
  itemsSubtotal: 'Items Subtotal',
  payableTotal: 'Payable Total',
  proceedToCheckout: 'Proceed to Checkout',
  fullName: 'Full Name',
  emailAddress: 'Email Address',
  password: 'Password',
  servingAcross: 'Serving Across',
  cardNotConfigured: 'Card payments are not enabled yet by the store owner',
} as const;

export type StringKey = keyof typeof en;

const ur: Record<StringKey, string> = {
  hotDeals: 'گرم ڈیلز',
  myOrders: 'میرے آرڈرز',
  adminPanel: 'ایڈمن پینل',
  signIn: 'سائن ان',
  signOut: 'سائن آؤٹ',
  cart: 'ٹوکری',
  registerStore: 'دکان رجسٹر کریں',
  foodGroceryCare: 'کھانا · گروسری · دیکھ بھال',
  checkout: 'چیک آؤٹ',
  placeOrder: 'آرڈر کریں',
  subtotal: 'ذیلی مجموعہ',
  deliveryFee: 'ڈیلیوری فیس',
  discount: 'رعایت',
  total: 'کل',
  free: 'مفت',
  searchPlaceholder: 'ریسٹورنٹ، کھانے، گروسری تلاش کریں…',
  home: 'ہوم',
  orders: 'آرڈرز',
  partner: 'پارٹنر',
  admin: 'ایڈمن',
  riderPanel: 'رائیڈر پینل',
  activeDeliveries: 'فعال ڈیلیوریاں',
  delivered: 'ڈیلیور شدہ',
  noAssignedOrders: 'ابھی آپ کو کوئی آرڈر نہیں ملا۔ ایڈمن یہاں ڈیلیوریاں دے گا۔',
  markPickedUp: 'اٹھا لیا نشان زد کریں',
  markDelivered: 'ڈیلیور نشان زد کریں',
  shareLiveLocation: 'لائیو لوکیشن شیئر کریں',
  stopSharingLocation: 'لوکیشن شیئر کرنا بند کریں',
  liveLocation: 'رائیڈر کی لائیو لوکیشن',
  simulatedTracking: 'فرضی ٹریکنگ (رائیڈر نے ابھی لائیو لوکیشن شیئر نہیں کی)',
  lastUpdated: 'آخری اپڈیٹ',
  viewOnMap: 'نقشے پر دیکھیں',
  delivery: 'ڈیلیوری',
  pickup: 'خود لے جائیں',
  viewAllCategories: 'تمام زمرے دیکھیں',
  hotDealsFlash: 'گرم ڈیلز اور فلیش آفرز',
  mealTimeCravings: 'کھانے کے وقت کی پسند',
  popularStoresIn: 'مشہور ریسٹورنٹ اور دکانیں',
  partnerWithUs: 'ہمارے ساتھ پارٹنر بنیں اور دکانیں دیکھیں',
  growWithUs: 'ہمارے ساتھ بڑھیں',
  becomePartner: 'پارٹنر ریسٹورنٹ بنیں',
  rideWithUs: 'ہمارے ساتھ رائیڈ کریں',
  deliveringIn: 'ڈیلیوری دستیاب ہے',
  openOnPhone: 'اپنے فون پر کھولیں',
  liveOrderTracking: 'لائیو آرڈر ٹریکنگ',
  orderStatus: 'آرڈر کی حالت',
  orderReceipt: 'آرڈر کی رسید',
  rateRiderStore: 'رائیڈر اور دکان کو ریٹ کریں',
  noOrdersYet: 'ابھی کوئی آرڈر نہیں',
  browseRestaurants: 'ریسٹورنٹ دیکھیں',
  paymentMethod: 'ادائیگی کا طریقہ',
  contactInformation: 'رابطے کی معلومات',
  deliveryAddress: 'ڈیلیوری کا پتہ',
  itemsSubtotal: 'اشیاء کا ذیلی مجموعہ',
  payableTotal: 'قابل ادائیگی کل',
  proceedToCheckout: 'چیک آؤٹ پر جائیں',
  fullName: 'پورا نام',
  emailAddress: 'ای میل ایڈریس',
  password: 'پاس ورڈ',
  servingAcross: 'سروس دستیاب ہے',
  cardNotConfigured: 'دکان کے مالک نے ابھی کارڈ ادائیگی فعال نہیں کی',
};

const ar: Record<StringKey, string> = {
  hotDeals: 'عروض ساخنة',
  myOrders: 'طلباتي',
  adminPanel: 'لوحة الإدارة',
  signIn: 'تسجيل الدخول',
  signOut: 'تسجيل الخروج',
  cart: 'السلة',
  registerStore: 'سجّل متجرك',
  foodGroceryCare: 'طعام · بقالة · عناية',
  checkout: 'الدفع',
  placeOrder: 'تأكيد الطلب',
  subtotal: 'المجموع الفرعي',
  deliveryFee: 'رسوم التوصيل',
  discount: 'الخصم',
  total: 'الإجمالي',
  free: 'مجاني',
  searchPlaceholder: 'ابحث عن مطاعم وأطباق وبقالة…',
  home: 'الرئيسية',
  orders: 'الطلبات',
  partner: 'الشريك',
  admin: 'الإدارة',
  riderPanel: 'لوحة السائق',
  activeDeliveries: 'طلبات نشطة',
  delivered: 'تم التوصيل',
  noAssignedOrders: 'لا توجد طلبات مسندة إليك بعد. ستظهر هنا عند تعيينها من الإدارة.',
  markPickedUp: 'تم الاستلام',
  markDelivered: 'تم التوصيل',
  shareLiveLocation: 'مشاركة الموقع المباشر',
  stopSharingLocation: 'إيقاف مشاركة الموقع',
  liveLocation: 'موقع السائق المباشر',
  simulatedTracking: 'تتبع تجريبي (لم يشارك السائق موقعه المباشر بعد)',
  lastUpdated: 'آخر تحديث',
  viewOnMap: 'عرض على الخريطة',
  delivery: 'توصيل',
  pickup: 'استلام',
  viewAllCategories: 'عرض كل الفئات',
  hotDealsFlash: 'عروض ساخنة وعروض فلاش',
  mealTimeCravings: 'اختيارات حسب وقت الوجبة',
  popularStoresIn: 'المطاعم والمتاجر الشهيرة في',
  partnerWithUs: 'شاركنا واستكشف المتاجر',
  growWithUs: 'انمُ معنا',
  becomePartner: 'كن مطعمًا شريكًا',
  rideWithUs: 'اعمل معنا كسائق',
  deliveringIn: 'نوصل في',
  openOnPhone: 'افتح على هاتفك',
  liveOrderTracking: 'تتبع الطلب المباشر',
  orderStatus: 'حالة الطلب',
  orderReceipt: 'إيصال الطلب',
  rateRiderStore: 'قيّم السائق والمتجر',
  noOrdersYet: 'لا توجد طلبات بعد',
  browseRestaurants: 'تصفح المطاعم',
  paymentMethod: 'طريقة الدفع',
  contactInformation: 'معلومات التواصل',
  deliveryAddress: 'عنوان التوصيل',
  itemsSubtotal: 'المجموع الفرعي للعناصر',
  payableTotal: 'الإجمالي المستحق',
  proceedToCheckout: 'المتابعة إلى الدفع',
  fullName: 'الاسم الكامل',
  emailAddress: 'البريد الإلكتروني',
  password: 'كلمة المرور',
  servingAcross: 'نخدم في',
  cardNotConfigured: 'لم يفعّل صاحب المتجر الدفع بالبطاقة بعد',
};

export const STRINGS: Record<LanguageCode, Record<StringKey, string>> = { en, ur, ar };
export const LANGUAGES: { code: LanguageCode; label: string; rtl: boolean }[] = [
  { code: 'en', label: 'English', rtl: false },
  { code: 'ur', label: 'اردو', rtl: true },
  { code: 'ar', label: 'العربية', rtl: true },
];

function isLanguage(value: string | null | undefined): value is LanguageCode {
  return value === 'en' || value === 'ur' || value === 'ar';
}

export function resolveLanguage(): LanguageCode {
  if (typeof window !== 'undefined') {
    try {
      const stored = window.localStorage.getItem('zaikadrop-language');
      if (isLanguage(stored)) return stored;
    } catch {
      /* storage unavailable */
    }
  }
  const fromEnv = (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_LANGUAGE;
  if (isLanguage(fromEnv)) return fromEnv;
  return ACTIVE_MARKET.defaultLanguage;
}

export const ACTIVE_LANGUAGE: LanguageCode = resolveLanguage();

export function t(key: StringKey): string {
  return STRINGS[ACTIVE_LANGUAGE][key] ?? STRINGS.en[key] ?? key;
}

/** Persist a language choice and reload so every label re-renders. */
export function setLanguage(code: LanguageCode): void {
  try {
    window.localStorage.setItem('zaikadrop-language', code);
  } catch {
    /* storage unavailable */
  }
  window.location.reload();
}

/** Set <html lang/dir> for the active language (RTL for Urdu/Arabic). */
export function applyDocumentLanguage(): void {
  if (typeof document === 'undefined') return;
  const meta = LANGUAGES.find((l) => l.code === ACTIVE_LANGUAGE);
  document.documentElement.lang = ACTIVE_LANGUAGE;
  document.documentElement.dir = meta?.rtl ? 'rtl' : 'ltr';
}

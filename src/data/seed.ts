import {
  AddonOption,
  ChatMessage,
  City,
  CuisineId,
  FlashDeal,
  MealTimeId,
  MenuCategory,
  MenuItem,
  Order,
  PromoBanner,
  PromoRule,
  Restaurant,
  SavedAddress,
  SizeOption,
} from '../types/app';
import { ACTIVE_MARKET, formatMoney } from '../config/markets';

export const IMAGES = {
  karahi: '/src/assets/images/rest_karahi_cover_1797834215978.jpg',
  biryani: '/src/assets/images/rest_biryani_cover_1797834215916.jpg',
  burger: '/src/assets/images/rest_burger_cover_1797834216833.jpg',
  pizza: '/src/assets/images/rest_pizza_cover_1797834215874.jpg',
  tikka: '/src/assets/images/dish_tikka_platter_1797834217483.jpg',
  margarita: '/src/assets/images/dish_mint_margarita_1797834217772.jpg',
  chinese: '/src/assets/images/rest_chinese_cover_1797834462476.jpg',
  dessert: '/src/assets/images/rest_dessert_cover_1797834461095.jpg',
  grocery: '/src/assets/images/store_grocery_mart_1798054462780.jpg',
  produce: '/src/assets/images/store_fresh_produce_1798054463009.jpg',
  pharmacy: '/src/assets/images/store_pharmacy_care_1798054465635.jpg',
};

export const PRESET_COVERS: { label: string; url: string }[] = [
  { label: 'Biryani & Desi', url: IMAGES.biryani },
  { label: 'Karahi & BBQ', url: IMAGES.karahi },
  { label: 'Fast Food & Burgers', url: IMAGES.burger },
  { label: 'Wood-Fired Pizza', url: IMAGES.pizza },
  { label: 'Grocery Mart', url: IMAGES.grocery },
  { label: 'Fresh Fruits & Veg', url: IMAGES.produce },
  { label: 'Sweets & Bakery', url: IMAGES.dessert },
  { label: 'Pharmacy & Care', url: IMAGES.pharmacy },
];

export const CITIES: City[] = ACTIVE_MARKET.cities;

export const CUISINES: { id: CuisineId; label: string; tint: string }[] = [
  { id: 'all', label: 'All', tint: 'text-emerald-700 dark:text-emerald-300' },
  { id: 'biryani_desi', label: 'Biryani & Desi', tint: 'text-amber-600 dark:text-amber-400' },
  { id: 'fast_food', label: 'Fast Food', tint: 'text-orange-600 dark:text-orange-400' },
  { id: 'pizza', label: 'Pizza', tint: 'text-red-600 dark:text-red-400' },
  { id: 'grocery', label: 'Grocery', tint: 'text-teal-600 dark:text-teal-400' },
  { id: 'fresh_produce', label: 'Fresh Fruits & Veg', tint: 'text-green-600 dark:text-green-400' },
  { id: 'sweets_bakery', label: 'Sweets & Bakery', tint: 'text-pink-600 dark:text-pink-400' },
  { id: 'medicines', label: 'Medicines', tint: 'text-sky-600 dark:text-sky-400' },
];

export const MEAL_TIMES: { id: MealTimeId; label: string }[] = [
  { id: 'all', label: 'All Day' },
  { id: 'breakfast', label: 'Breakfast (Nashta)' },
  { id: 'lunch', label: 'Lunch Deals' },
  { id: 'chai_snacks', label: 'Evening Chai & Snacks' },
  { id: 'midnight', label: 'Midnight Cravings' },
];

export const MENU_CATEGORIES: MenuCategory[] = [
  'Popular',
  'Main Course',
  'Deals',
  'Sides & Drinks',
  'Desserts',
  'Essentials',
];

export const PROMO_BANNERS: PromoBanner[] = [
  {
    id: 'promo-welcome20',
    badge: 'NEW USER',
    code: 'WELCOME20',
    title: 'Flat 20% OFF Your Online Order',
    subtitle: 'Use code: WELCOME20',
    variant: 'forest',
    icon: 'offer',
  },
  {
    id: 'promo-freedel',
    badge: 'LIMITED',
    code: 'FREEDEL',
    title: `Free Delivery Across ${ACTIVE_MARKET.defaultCity}`,
    subtitle: `On orders above ${formatMoney(ACTIVE_MARKET.freeDeliveryThreshold)}`,
    variant: 'deep',
    icon: 'delivery',
  },
];

export const PROMO_RULES: Record<string, PromoRule> = {
  WELCOME20: {
    code: 'WELCOME20',
    description: 'WELCOME20 applied: Flat 20% discount unlocked!',
    discountType: 'percent',
    value: 20,
    minOrder: 250,
  },
  SAVE20: {
    code: 'SAVE20',
    description: 'SAVE20 applied: 20% discount unlocked!',
    discountType: 'percent',
    value: 20,
    minOrder: 300,
  },
  FREEDEL: {
    code: 'FREEDEL',
    description: 'FREEDEL applied: Delivery fee waived!',
    discountType: 'free_delivery',
    value: 0,
    minOrder: 500,
  },
};

export const SAVED_ADDRESSES: SavedAddress[] = [
  {
    id: 'home',
    label: 'Home',
    detail: 'House 14-B, Street 4, Model Town, Vehari',
  },
  {
    id: 'office',
    label: 'Office',
    detail: 'Suite 3, Club Road Business Plaza, Vehari',
  },
  {
    id: 'custom',
    label: 'Custom Address',
    detail: '',
  },
];

export const STANDARD_SIZES: SizeOption[] = [
  { id: 'small', label: 'Small', extraPrice: 0 },
  { id: 'medium', label: 'Medium', extraPrice: 200 },
  { id: 'large', label: 'Large', extraPrice: 400 },
];

export const STANDARD_ADDONS: AddonOption[] = [
  { id: 'extra-cheese', label: 'Extra Cheese', price: 120 },
  { id: 'raita', label: 'Raita', price: 80 },
  { id: 'cold-drink', label: 'Cold Drink', price: 150 },
];

const PACK_SIZES: SizeOption[] = [
  { id: 'small', label: 'Small Pack', extraPrice: 0 },
  { id: 'medium', label: 'Medium Pack', extraPrice: 180 },
  { id: 'large', label: 'Large Family Pack', extraPrice: 380 },
];

const GROCERY_ADDONS: AddonOption[] = [
  { id: 'paper-bag', label: 'Eco Paper Carry Bag', price: 20 },
  { id: 'cold-drink', label: 'Cold Drink (1.5L)', price: 210 },
  { id: 'extra-ice', label: 'Chilled Pack / Extra Ice', price: 40 },
];

const PHARMA_SIZES: SizeOption[] = [
  { id: 'small', label: 'Standard Strip / Small', extraPrice: 0 },
  { id: 'medium', label: 'Medium Pack', extraPrice: 160 },
  { id: 'large', label: 'Family Value Box', extraPrice: 340 },
];

const PHARMA_ADDONS: AddonOption[] = [
  { id: 'sanitizer', label: 'Pocket Hand Sanitizer', price: 180 },
  { id: 'ors', label: 'Hydration ORS Sachets (4)', price: 120 },
  { id: 'mask', label: 'Surgical Masks (5 pcs)', price: 90 },
];

function makeItem(
  restaurantId: string,
  id: string,
  name: string,
  description: string,
  price: number,
  image: string,
  category: MenuCategory,
  sizes: SizeOption[],
  addons: AddonOption[],
  opts?: {
    originalPrice?: number;
    badge?: string;
    mealTimes?: Exclude<MealTimeId, 'all'>[];
  }
): MenuItem {
  return {
    id,
    restaurantId,
    name,
    description,
    price,
    image,
    category,
    sizes,
    addons,
    originalPrice: opts?.originalPrice,
    badge: opts?.badge,
    mealTimes: opts?.mealTimes,
  };
}

export const INITIAL_RESTAURANTS: Restaurant[] = [
  /* 1. Biryani & Desi (12 official items across Al-Rehmat + Royal Karahi) */
  {
    id: 'al-rehmat-biryani',
    name: 'Al-Rehmat Biryani & Desi Dastarkhwan',
    city: ACTIVE_MARKET.defaultCity,
    cuisines: ['biryani_desi'],
    cuisineLabel: 'Biryani · Pulao · Nashta',
    mealTimes: ['breakfast', 'lunch', 'chai_snacks', 'midnight'],
    address: 'Club Road, Near Gymkhana, Vehari',
    rating: 4.9,
    reviewCount: '620+',
    deliveryTime: '20-30 min',
    deliveryMinutes: 25,
    deliveryFee: 0,
    minOrder: 300,
    openingHours: '7 AM – 1 AM',
    promoLabel: 'Free Delivery',
    coverImage: IMAGES.biryani,
    items: [
      makeItem('al-rehmat-biryani', 'bd-1', 'Special Chicken Dum Biryani', 'Fragrant saffron basmati layered with juicy masala chicken and golden onions.', 490, IMAGES.biryani, 'Popular', STANDARD_SIZES, STANDARD_ADDONS, { originalPrice: 690, badge: '30% OFF', mealTimes: ['lunch', 'midnight'] }),
      makeItem('al-rehmat-biryani', 'bd-2', 'Sindhi Masala Chicken Biryani', 'Fiery spiced Sindhi biryani with potatoes, plums, and fresh mint.', 540, IMAGES.biryani, 'Popular', STANDARD_SIZES, STANDARD_ADDONS, { badge: 'Best Seller', mealTimes: ['lunch', 'midnight'] }),
      makeItem('al-rehmat-biryani', 'bd-3', 'Beef Yakhni Pulao', 'Slow-simmered bone broth basmati rice served with tender beef chunks.', 620, IMAGES.biryani, 'Main Course', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['lunch'] }),
      makeItem('al-rehmat-biryani', 'bd-4', 'Lahori Halwa Puri Nashta Box', '4 fluffy puris, spicy chana masala, aloo bhujia & warm suji halwa.', 380, IMAGES.tikka, 'Popular', STANDARD_SIZES, STANDARD_ADDONS, { badge: 'Morning Special', mealTimes: ['breakfast'] }),
      makeItem('al-rehmat-biryani', 'bd-5', 'Chana Masala & 2 Paratha Set', 'Rich desi chickpea curry cooked with black cardamom and crispy parathas.', 320, IMAGES.karahi, 'Main Course', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['breakfast', 'lunch'] }),
      makeItem('al-rehmat-biryani', 'bd-6', 'Shahi Beef Nihari', 'Overnight slow-cooked shank curry garnished with ginger, lemon & chilies.', 890, IMAGES.karahi, 'Main Course', STANDARD_SIZES, STANDARD_ADDONS, { badge: 'Chef Pick', mealTimes: ['breakfast', 'midnight'] }),
      makeItem('al-rehmat-biryani', 'bd-7', 'Special Desi Chicken Haleem', 'Slow-beaten wheat, lentils, and shredded chicken topped with tarka.', 420, IMAGES.biryani, 'Deals', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['lunch', 'chai_snacks'] }),
      makeItem('al-rehmat-biryani', 'bd-8', 'Doodh Patti & Samosa Duo', 'Rich cardamom doodh patti paired with 2 crispy potato samosas & chutney.', 260, IMAGES.margarita, 'Sides & Drinks', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['breakfast', 'chai_snacks'] }),
    ],
  },
  {
    id: 'vehari-karahi-bbq',
    name: 'Royal Karahi & Charcoal BBQ',
    city: ACTIVE_MARKET.defaultCity,
    cuisines: ['biryani_desi'],
    cuisineLabel: 'Karahi · Seekh Kabab · Tikka',
    mealTimes: ['lunch', 'midnight'],
    address: 'Tariq Bin Ziad Colony, Vehari',
    rating: 4.8,
    reviewCount: '495+',
    deliveryTime: '20-30 min',
    deliveryMinutes: 25,
    deliveryFee: 0,
    minOrder: 350,
    openingHours: '12 PM – 1 AM',
    promoLabel: 'Free Delivery',
    coverImage: IMAGES.karahi,
    items: [
      makeItem('vehari-karahi-bbq', 'bd-9', 'Desi Chicken Karahi (Half)', 'Sizzling iron-wok tomato & ginger chicken karahi topped with green chilies.', 1290, IMAGES.karahi, 'Popular', STANDARD_SIZES, STANDARD_ADDONS, { badge: 'Best Seller', mealTimes: ['lunch', 'midnight'] }),
      makeItem('vehari-karahi-bbq', 'bd-10', 'Special Desi Mutton Karahi', 'Tender mutton slow-cooked in fresh tomatoes, ginger & crushed black pepper.', 1850, IMAGES.karahi, 'Popular', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['lunch', 'midnight'] }),
      makeItem('vehari-karahi-bbq', 'bd-11', 'Charcoal Beef Seekh Kabab (4 pcs)', 'Juicy flame-grilled spiced skewers served with mint chutney & hot naan.', 680, IMAGES.tikka, 'Main Course', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['lunch', 'midnight'] }),
      makeItem('vehari-karahi-bbq', 'bd-12', 'Creamy Malai Boti Platter', 'Melt-in-mouth charcoal grilled chicken cubes marinated in fresh cream.', 820, IMAGES.tikka, 'Main Course', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['lunch', 'midnight'] }),
    ],
  },

  /* 2. Fast Food (12 official items) */
  {
    id: 'vehari-crunch',
    name: 'Crunch Craft Fast Food & Grill',
    city: ACTIVE_MARKET.defaultCity,
    cuisines: ['fast_food'],
    cuisineLabel: 'Zinger · Burgers · Fries · Wok',
    mealTimes: ['lunch', 'chai_snacks', 'midnight'],
    address: 'Model Town Main Blvd, Vehari',
    rating: 4.8,
    reviewCount: '480+',
    deliveryTime: '25-35 min',
    deliveryMinutes: 30,
    deliveryFee: 59,
    minOrder: 350,
    openingHours: '12 PM – 2 AM',
    promoLabel: '25% OFF',
    coverImage: IMAGES.burger,
    items: [
      makeItem('vehari-crunch', 'ff-1', 'Crispy Zinger Burger Combo', 'Golden buttermilk fried chicken fillet, cheddar slice, crisp fries & chilled drink.', 550, IMAGES.burger, 'Popular', STANDARD_SIZES, STANDARD_ADDONS, { originalPrice: 740, badge: '25% OFF', mealTimes: ['lunch', 'midnight'] }),
      makeItem('vehari-crunch', 'ff-2', 'Double Beef Smash Burger', 'Two seared beef patties, melted cheddar, pickles & house smoky sauce.', 790, IMAGES.burger, 'Popular', STANDARD_SIZES, STANDARD_ADDONS, { badge: 'Best Seller', mealTimes: ['lunch', 'midnight'] }),
      makeItem('vehari-crunch', 'ff-3', 'Grilled Chicken Shawarma', 'Garlic sauce, pickled veggies & chargrilled chicken wrapped in soft pita.', 320, IMAGES.tikka, 'Main Course', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['chai_snacks', 'midnight'] }),
      makeItem('vehari-crunch', 'ff-4', 'Garlic Mayo Loaded Fries', 'Crispy masala fries topped with chicken chunks, jalapenos & cheese drizzle.', 420, IMAGES.burger, 'Deals', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['chai_snacks', 'midnight'] }),
      makeItem('vehari-crunch', 'ff-5', 'Golden Chicken Broast (Quarter)', 'Pressure-fried crispy chicken served with bun, garlic dip & coleslaw.', 590, IMAGES.tikka, 'Main Course', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['lunch', 'midnight'] }),
      makeItem('vehari-crunch', 'ff-6', 'Crispy Hot Wings (6 pcs)', 'Fiery spiced batter wings tossed with tangy barbecue dip.', 480, IMAGES.tikka, 'Sides & Drinks', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['chai_snacks', 'midnight'] }),
      makeItem('vehari-crunch', 'ff-7', 'Chicken Club Sandwich', 'Triple-decker toasted sandwich with grilled chicken, egg, cheese & fries.', 510, IMAGES.burger, 'Main Course', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['lunch', 'chai_snacks'] }),
      makeItem('vehari-crunch', 'ff-8', 'Spicy Chicken Roll Paratha', 'Flaky paratha stuffed with smoky tikka chunks, onions & imli mint sauce.', 340, IMAGES.tikka, 'Deals', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['chai_snacks', 'midnight'] }),
      makeItem('vehari-crunch', 'ff-9', 'Crispy Chicken Nuggets (9 pcs)', 'Tender bite-sized golden nuggets with honey mustard & ketchup.', 430, IMAGES.burger, 'Sides & Drinks', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['chai_snacks', 'midnight'] }),
      makeItem('vehari-crunch', 'ff-10', 'Spicy Chicken Chow Mein', 'Wok-tossed noodles with glazed chicken strips and crisp bell peppers.', 680, IMAGES.chinese, 'Main Course', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['lunch', 'midnight'] }),
      makeItem('vehari-crunch', 'ff-11', 'Chicken Manchurian & Fried Rice', 'Tangy red glaze chicken served alongside garlic egg fried rice.', 790, IMAGES.chinese, 'Deals', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['lunch', 'midnight'] }),
      makeItem('vehari-crunch', 'ff-12', 'Peri-Peri Crispy Chicken Wrap', 'Spicy peri-peri tenders rolled with crisp lettuce and creamy ranch.', 450, IMAGES.burger, 'Popular', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['lunch', 'chai_snacks'] }),
    ],
  },

  /* 3. Pizza (12 official items) */
  {
    id: 'crust-oven-vehari',
    name: 'OvenCraft Artisan Pizza',
    city: ACTIVE_MARKET.defaultCity,
    cuisines: ['pizza'],
    cuisineLabel: 'Pizza · Crown Crust · Sides',
    mealTimes: ['lunch', 'chai_snacks', 'midnight'],
    address: 'College Road, Vehari',
    rating: 4.7,
    reviewCount: '310+',
    deliveryTime: '25-35 min',
    deliveryMinutes: 30,
    deliveryFee: 0,
    minOrder: 450,
    openingHours: '12 PM – 1:30 AM',
    promoLabel: 'Free Delivery',
    coverImage: IMAGES.pizza,
    items: [
      makeItem('crust-oven-vehari', 'pz-1', 'Chicken Tikka Cheese Burst Pizza', 'Wood-fired crust loaded with smoky chicken tikka, olives & mozzarella.', 990, IMAGES.pizza, 'Popular', STANDARD_SIZES, STANDARD_ADDONS, { originalPrice: 1350, badge: '27% OFF', mealTimes: ['lunch', 'midnight'] }),
      makeItem('crust-oven-vehari', 'pz-2', 'Malai Boti Crown Crust', 'Creamy garlic sauce base, charcoal malai tikka & herb cheese crown.', 1390, IMAGES.pizza, 'Popular', STANDARD_SIZES, STANDARD_ADDONS, { badge: 'Chef Pick', mealTimes: ['lunch', 'midnight'] }),
      makeItem('crust-oven-vehari', 'pz-3', 'Smoky Fajita Supreme Pizza', 'Chargrilled fajita chicken, bell peppers, black olives & oregano butter.', 1190, IMAGES.pizza, 'Main Course', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['lunch', 'midnight'] }),
      makeItem('crust-oven-vehari', 'pz-4', 'Behari Kabab Special Pizza', 'Bold spiced behari beef kabab toppings with red onions & mint drizzle.', 1350, IMAGES.pizza, 'Main Course', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['lunch', 'midnight'] }),
      makeItem('crust-oven-vehari', 'pz-5', 'Classic Margherita Cheese Pizza', 'Fresh tomato marinara, melted mozzarella & sweet basil leaves.', 890, IMAGES.pizza, 'Popular', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['lunch', 'chai_snacks'] }),
      makeItem('crust-oven-vehari', 'pz-6', 'Beef Pepperoni Feast Pizza', 'Crispy pepperoni slices layered generously over bubbly golden cheese.', 1420, IMAGES.pizza, 'Main Course', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['midnight'] }),
      makeItem('crust-oven-vehari', 'pz-7', 'BBQ Chicken Ranch Pizza', 'Tangy barbecue glaze, smoked chicken, mushrooms & creamy ranch swirl.', 1280, IMAGES.pizza, 'Main Course', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['lunch', 'midnight'] }),
      makeItem('crust-oven-vehari', 'pz-8', 'Garden Veggie Delight Pizza', 'Sweet corn, olives, capsicum, onions & tomatoes on crispy crust.', 950, IMAGES.pizza, 'Deals', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['lunch', 'chai_snacks'] }),
      makeItem('crust-oven-vehari', 'pz-9', 'Stuffed Cheese Crust Extreme', 'Cheesy filled edge crust loaded with double chicken & jalapenos.', 1490, IMAGES.pizza, 'Deals', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['midnight'] }),
      makeItem('crust-oven-vehari', 'pz-10', 'Peri-Peri Chicken Thin Crust', 'Crispy hand-tossed thin crust with fiery peri-peri chicken chunks.', 1220, IMAGES.pizza, 'Main Course', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['lunch', 'midnight'] }),
      makeItem('crust-oven-vehari', 'pz-11', 'Garlic Herb Bread Sticks (6 pcs)', 'Warm oven-baked butter garlic sticks served with cheesy marinara dip.', 390, IMAGES.pizza, 'Sides & Drinks', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['chai_snacks', 'midnight'] }),
      makeItem('crust-oven-vehari', 'pz-12', 'Cheesy Jalapeno Pizza Bites', 'Crispy golden cheese-stuffed bites paired with spicy garlic sauce.', 460, IMAGES.pizza, 'Sides & Drinks', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['chai_snacks', 'midnight'] }),
    ],
  },

  /* 4. Grocery (12 official items) */
  {
    id: 'kisan-grocery-mart',
    name: 'Kisan Daily Grocery Mart',
    city: ACTIVE_MARKET.defaultCity,
    cuisines: ['grocery'],
    cuisineLabel: 'Grocery · Pantry · Dairy & Eggs',
    mealTimes: ['breakfast', 'lunch', 'chai_snacks'],
    address: 'Rail Bazaar Road, Vehari',
    rating: 4.9,
    reviewCount: '540+',
    deliveryTime: '20-30 min',
    deliveryMinutes: 25,
    deliveryFee: 0,
    minOrder: 400,
    openingHours: '8 AM – 11 PM',
    promoLabel: 'Free Delivery',
    coverImage: IMAGES.grocery,
    items: [
      makeItem('kisan-grocery-mart', 'gr-1', 'Monthly Pantry Essentials Bundle', '2kg Super Basmati Rice, 1L Cooking Oil, 1kg Daal Masoor & Spices pack.', 1490, IMAGES.grocery, 'Popular', PACK_SIZES, GROCERY_ADDONS, { originalPrice: 1890, badge: '21% OFF', mealTimes: ['breakfast', 'lunch'] }),
      makeItem('kisan-grocery-mart', 'gr-2', 'Super Kernel Basmati Rice (5kg)', 'Aged extra-long grain aromatic Pakistani basmati rice.', 1750, IMAGES.grocery, 'Essentials', PACK_SIZES, GROCERY_ADDONS, { mealTimes: ['lunch'] }),
      makeItem('kisan-grocery-mart', 'gr-3', 'Chakki Whole Wheat Atta (10kg)', 'Freshly stone-milled whole wheat flour for soft homemade rotis.', 1480, IMAGES.grocery, 'Essentials', PACK_SIZES, GROCERY_ADDONS, { mealTimes: ['breakfast', 'lunch'] }),
      makeItem('kisan-grocery-mart', 'gr-4', 'Premium Cooking Oil (5L Tin)', 'Light cholesterol-free refined sunflower cooking oil.', 2690, IMAGES.grocery, 'Essentials', PACK_SIZES, GROCERY_ADDONS, { mealTimes: ['lunch'] }),
      makeItem('kisan-grocery-mart', 'gr-5', 'Red Daal Masoor (1kg)', 'Cleaned and sorted premium red split lentils.', 340, IMAGES.grocery, 'Essentials', PACK_SIZES, GROCERY_ADDONS, { mealTimes: ['lunch'] }),
      makeItem('kisan-grocery-mart', 'gr-6', 'Daal Chana Premium (1kg)', 'High-protein yellow split chickpeas perfect for curries.', 310, IMAGES.grocery, 'Essentials', PACK_SIZES, GROCERY_ADDONS, { mealTimes: ['lunch'] }),
      makeItem('kisan-grocery-mart', 'gr-7', 'Tapal Danedar Tea (450g)', 'Rich strong blend of Kenyan loose leaf black tea.', 790, IMAGES.grocery, 'Popular', PACK_SIZES, GROCERY_ADDONS, { badge: 'Daily Essential', mealTimes: ['breakfast', 'chai_snacks'] }),
      makeItem('kisan-grocery-mart', 'gr-8', 'Refined White Sugar (2kg)', 'Clean fine crystal sugar sealed in moisture-safe bag.', 310, IMAGES.grocery, 'Essentials', PACK_SIZES, GROCERY_ADDONS, { mealTimes: ['breakfast', 'chai_snacks'] }),
      makeItem('kisan-grocery-mart', 'gr-9', 'Farm Fresh Brown Eggs (12 pcs)', 'Freshly collected grade-A large farm eggs in protective tray.', 390, IMAGES.grocery, 'Popular', PACK_SIZES, GROCERY_ADDONS, { mealTimes: ['breakfast'] }),
      makeItem('kisan-grocery-mart', 'gr-10', 'Olpers Full Cream Milk (1L)', 'Pure UHT full cream milk for tea, desserts & breakfast.', 310, IMAGES.grocery, 'Popular', PACK_SIZES, GROCERY_ADDONS, { mealTimes: ['breakfast', 'chai_snacks'] }),
      makeItem('kisan-grocery-mart', 'gr-11', 'Himalayan Pink Salt (800g)', 'Natural mineral-rich Khewra pink rock salt.', 140, IMAGES.grocery, 'Essentials', PACK_SIZES, GROCERY_ADDONS, { mealTimes: ['lunch'] }),
      makeItem('kisan-grocery-mart', 'gr-12', 'National Biryani & Karahi Masala', 'Twin spice combo pack for authentic desi flavor at home.', 280, IMAGES.grocery, 'Deals', PACK_SIZES, GROCERY_ADDONS, { mealTimes: ['lunch'] }),
    ],
  },

  /* 5. Fresh Fruits & Veg (12 official items) */
  {
    id: 'green-basket-produce',
    name: 'Green Basket Fresh Fruits & Veg',
    city: ACTIVE_MARKET.defaultCity,
    cuisines: ['fresh_produce'],
    cuisineLabel: 'Fresh Fruits · Organic Sabzi',
    mealTimes: ['breakfast', 'lunch', 'chai_snacks'],
    address: 'Sabzi Mandi Gate 2, Vehari',
    rating: 4.8,
    reviewCount: '290+',
    deliveryTime: '15-25 min',
    deliveryMinutes: 20,
    deliveryFee: 49,
    minOrder: 300,
    openingHours: '7 AM – 10 PM',
    promoLabel: 'Farm Fresh',
    coverImage: IMAGES.produce,
    items: [
      makeItem('green-basket-produce', 'fp-1', 'Weekly Fresh Sabzi Basket (4kg)', 'Tomatoes, onions, potatoes, green chilies, spinach & fresh dhania.', 690, IMAGES.produce, 'Popular', PACK_SIZES, GROCERY_ADDONS, { originalPrice: 920, badge: '25% OFF', mealTimes: ['breakfast', 'lunch'] }),
      makeItem('green-basket-produce', 'fp-2', 'Sweet Chaunsa Mangoes (1kg)', 'Juicy golden Vehari-region orchard picked mangoes.', 420, IMAGES.produce, 'Popular', PACK_SIZES, GROCERY_ADDONS, { badge: 'Vehari Special', mealTimes: ['breakfast', 'chai_snacks'] }),
      makeItem('green-basket-produce', 'fp-3', 'Red Delicious Apples (1kg)', 'Crisp, sweet chilled Kashmiri apples hand-selected daily.', 360, IMAGES.produce, 'Popular', PACK_SIZES, GROCERY_ADDONS, { mealTimes: ['breakfast', 'chai_snacks'] }),
      makeItem('green-basket-produce', 'fp-4', 'Fresh Yellow Bananas (Dozen)', 'Naturally ripened energy-packed bananas.', 220, IMAGES.produce, 'Essentials', PACK_SIZES, GROCERY_ADDONS, { mealTimes: ['breakfast'] }),
      makeItem('green-basket-produce', 'fp-5', 'Juicy Kinnow Oranges (1kg)', 'Bright citrus oranges ideal for fresh breakfast juice.', 240, IMAGES.produce, 'Essentials', PACK_SIZES, GROCERY_ADDONS, { mealTimes: ['breakfast'] }),
      makeItem('green-basket-produce', 'fp-6', 'Farm Ripe Tomatoes (1kg)', 'Firm bright red tomatoes ideal for karahi & salads.', 180, IMAGES.produce, 'Essentials', PACK_SIZES, GROCERY_ADDONS, { mealTimes: ['lunch'] }),
      makeItem('green-basket-produce', 'fp-7', 'Fresh Red Onions (1kg)', 'Crisp kitchen staple red onions.', 160, IMAGES.produce, 'Essentials', PACK_SIZES, GROCERY_ADDONS, { mealTimes: ['lunch'] }),
      makeItem('green-basket-produce', 'fp-8', 'Golden Farm Potatoes (2kg)', 'Fresh unwashed soil-free multipurpose potatoes.', 240, IMAGES.produce, 'Essentials', PACK_SIZES, GROCERY_ADDONS, { mealTimes: ['lunch'] }),
      makeItem('green-basket-produce', 'fp-9', 'Crisp Organic Spinach (Palak)', 'Tender leafy green spinach bunch picked this morning.', 120, IMAGES.produce, 'Essentials', PACK_SIZES, GROCERY_ADDONS, { mealTimes: ['lunch'] }),
      makeItem('green-basket-produce', 'fp-10', 'Fresh Coriander & Mint Bundle', 'Fragrant green dhania & podina for raita and garnish.', 80, IMAGES.produce, 'Sides & Drinks', PACK_SIZES, GROCERY_ADDONS, { mealTimes: ['lunch'] }),
      makeItem('green-basket-produce', 'fp-11', 'Green Chilies & Lemons Pack', 'Spicy fresh hari mirch (250g) with juicy yellow lemons (250g).', 170, IMAGES.produce, 'Deals', PACK_SIZES, GROCERY_ADDONS, { mealTimes: ['lunch'] }),
      makeItem('green-basket-produce', 'fp-12', 'Sweet Red Carrots (1kg)', 'Crunchy seasonal carrots great for salad or halwa.', 150, IMAGES.produce, 'Essentials', PACK_SIZES, GROCERY_ADDONS, { mealTimes: ['breakfast', 'lunch'] }),
    ],
  },

  /* 6. Sweets & Bakery (12 official items) */
  {
    id: 'mithai-crumb-bakery',
    name: 'Mithai & Crumb Sweets Bakery',
    city: ACTIVE_MARKET.defaultCity,
    cuisines: ['sweets_bakery'],
    cuisineLabel: 'Sweets · Cakes · Chai Snacks',
    mealTimes: ['breakfast', 'chai_snacks', 'midnight'],
    address: 'Sharqi Colony Chowk, Vehari',
    rating: 4.9,
    reviewCount: '410+',
    deliveryTime: '20-30 min',
    deliveryMinutes: 25,
    deliveryFee: 39,
    minOrder: 300,
    openingHours: '8 AM – 12 AM',
    promoLabel: 'Fresh Baked',
    coverImage: IMAGES.dessert,
    items: [
      makeItem('mithai-crumb-bakery', 'sb-1', 'Molten Chocolate Fudge Cake', 'Rich dark chocolate cake box layered with warm glossy ganache.', 520, IMAGES.dessert, 'Popular', STANDARD_SIZES, STANDARD_ADDONS, { originalPrice: 700, badge: '26% OFF', mealTimes: ['chai_snacks', 'midnight'] }),
      makeItem('mithai-crumb-bakery', 'sb-2', 'Lotus Biscoff Cheesecake Slice', 'Velvety baked cheesecake crowned with caramelized Biscoff drizzle.', 620, IMAGES.dessert, 'Popular', STANDARD_SIZES, STANDARD_ADDONS, { badge: 'Best Seller', mealTimes: ['chai_snacks', 'midnight'] }),
      makeItem('mithai-crumb-bakery', 'sb-3', 'Warm Desi Gulab Jamun (500g)', 'Soft golden khoya dumplings soaked in fragrant cardamom rose syrup.', 690, IMAGES.dessert, 'Desserts', PACK_SIZES, GROCERY_ADDONS, { mealTimes: ['chai_snacks', 'midnight'] }),
      makeItem('mithai-crumb-bakery', 'sb-4', 'Royal Pistachio Barfi (500g)', 'Rich milk fudge topped with roasted green pistachios & silver leaf.', 780, IMAGES.dessert, 'Desserts', PACK_SIZES, GROCERY_ADDONS, { mealTimes: ['chai_snacks'] }),
      makeItem('mithai-crumb-bakery', 'sb-5', 'Classic Motichoor Laddu (500g)', 'Melt-in-mouth saffron boondi laddus prepared in pure desi ghee.', 640, IMAGES.dessert, 'Desserts', PACK_SIZES, GROCERY_ADDONS, { mealTimes: ['chai_snacks'] }),
      makeItem('mithai-crumb-bakery', 'sb-6', 'Golden Cake Rusk Tin', 'Crispy cardamom bakery rusks perfect for morning or evening chai.', 440, IMAGES.dessert, 'Popular', PACK_SIZES, GROCERY_ADDONS, { mealTimes: ['breakfast', 'chai_snacks'] }),
      makeItem('mithai-crumb-bakery', 'sb-7', 'Belgian Caramel Berry Waffles', 'Crisp golden waffles topped with whipped cream & warm caramel.', 580, IMAGES.dessert, 'Desserts', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['chai_snacks', 'midnight'] }),
      makeItem('mithai-crumb-bakery', 'sb-8', 'Fresh Butter Croissant (2 pcs)', 'Flaky laminated golden French butter croissants baked fresh daily.', 360, IMAGES.dessert, 'Popular', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['breakfast', 'chai_snacks'] }),
      makeItem('mithai-crumb-bakery', 'sb-9', 'Red Velvet Cream Cheese Pastry', 'Moist cocoa-tinted sponge layered with tangy cream cheese frosting.', 390, IMAGES.dessert, 'Desserts', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['chai_snacks', 'midnight'] }),
      makeItem('mithai-crumb-bakery', 'sb-10', 'Toasted Coconut Macaroons (Box)', 'Chewy golden coconut cookies ideal with hot chai or coffee.', 420, IMAGES.dessert, 'Deals', PACK_SIZES, GROCERY_ADDONS, { mealTimes: ['breakfast', 'chai_snacks'] }),
      makeItem('mithai-crumb-bakery', 'sb-11', 'Crunchy Almond Zeera Biscuits', 'Sweet-savory bakery biscuit assortment packed fresh.', 380, IMAGES.dessert, 'Essentials', PACK_SIZES, GROCERY_ADDONS, { mealTimes: ['breakfast', 'chai_snacks'] }),
      makeItem('mithai-crumb-bakery', 'sb-12', 'Chilled Mango Mousse Cup', 'Light airy sweet mango cream dessert topped with fruit jelly.', 340, IMAGES.dessert, 'Desserts', STANDARD_SIZES, STANDARD_ADDONS, { mealTimes: ['midnight'] }),
    ],
  },

  /* 7. Medicines (12 official items) */
  {
    id: 'sehat-care-pharmacy',
    name: 'Sehat Care Express Pharmacy',
    city: ACTIVE_MARKET.defaultCity,
    cuisines: ['medicines'],
    cuisineLabel: 'Medicines · Vitamins · First Aid',
    mealTimes: ['breakfast', 'lunch', 'chai_snacks', 'midnight'],
    address: 'DHQ Hospital Road, Vehari',
    rating: 4.9,
    reviewCount: '360+',
    deliveryTime: '15-25 min',
    deliveryMinutes: 20,
    deliveryFee: 0,
    minOrder: 250,
    openingHours: 'Open 24 Hours',
    promoLabel: '24/7 Express',
    coverImage: IMAGES.pharmacy,
    items: [
      makeItem('sehat-care-pharmacy', 'md-1', 'Home First-Aid Essentials Kit', 'Antiseptic wipes, sterile bandages, digital thermometer & cotton roll.', 890, IMAGES.pharmacy, 'Popular', PHARMA_SIZES, PHARMA_ADDONS, { badge: 'Best Seller', mealTimes: ['breakfast', 'lunch', 'chai_snacks', 'midnight'] }),
      makeItem('sehat-care-pharmacy', 'md-2', 'Paracetamol Fever Relief Pack', 'Fast-acting tablets for headache, fever, and mild body aches.', 120, IMAGES.pharmacy, 'Popular', PHARMA_SIZES, PHARMA_ADDONS, { mealTimes: ['breakfast', 'lunch', 'chai_snacks', 'midnight'] }),
      makeItem('sehat-care-pharmacy', 'md-3', 'Daily Multivitamin Tablets (30)', 'Complete daily minerals & vitamins for energy and wellness.', 720, IMAGES.pharmacy, 'Essentials', PHARMA_SIZES, PHARMA_ADDONS, { mealTimes: ['breakfast'] }),
      makeItem('sehat-care-pharmacy', 'md-4', 'Vitamin C Effervescent Tubes', 'Refreshing citrus immunity support fizz tablets.', 450, IMAGES.pharmacy, 'Popular', PHARMA_SIZES, PHARMA_ADDONS, { mealTimes: ['breakfast', 'lunch'] }),
      makeItem('sehat-care-pharmacy', 'md-5', 'Hydration ORS Sachets (Pack of 6)', 'Electrolyte replenishment salts for dehydration and heat.', 180, IMAGES.pharmacy, 'Essentials', PHARMA_SIZES, PHARMA_ADDONS, { mealTimes: ['breakfast', 'lunch', 'midnight'] }),
      makeItem('sehat-care-pharmacy', 'md-6', 'Digital Fever Thermometer', 'Fast 10-second flexible tip accurate LCD clinical thermometer.', 490, IMAGES.pharmacy, 'Essentials', PHARMA_SIZES, PHARMA_ADDONS, { mealTimes: ['breakfast', 'lunch', 'midnight'] }),
      makeItem('sehat-care-pharmacy', 'md-7', 'Antiseptic Liquid (250ml)', 'Gentle disinfectant solution for cuts, scrapes, and hygiene.', 340, IMAGES.pharmacy, 'Essentials', PHARMA_SIZES, PHARMA_ADDONS, { mealTimes: ['lunch'] }),
      makeItem('sehat-care-pharmacy', 'md-8', 'Sterile Bandage & Plaster Roll', 'Breathable adhesive bandages and soft medical gauze kit.', 220, IMAGES.pharmacy, 'Essentials', PHARMA_SIZES, PHARMA_ADDONS, { mealTimes: ['lunch'] }),
      makeItem('sehat-care-pharmacy', 'md-9', 'Herbal Cough & Throat Syrup', 'Soothing ivy leaf & honey syrup for dry or chesty coughs.', 310, IMAGES.pharmacy, 'Popular', PHARMA_SIZES, PHARMA_ADDONS, { mealTimes: ['breakfast', 'midnight'] }),
      makeItem('sehat-care-pharmacy', 'md-10', 'Pocket Hand Sanitizer Gel', '70% alcohol moisturizing antibacterial gel (100ml).', 190, IMAGES.pharmacy, 'Sides & Drinks', PHARMA_SIZES, PHARMA_ADDONS, { mealTimes: ['breakfast', 'chai_snacks'] }),
      makeItem('sehat-care-pharmacy', 'md-11', 'Calcium + Vitamin D3 Softgels', 'Daily bone and joint strength nutritional supplement.', 680, IMAGES.pharmacy, 'Essentials', PHARMA_SIZES, PHARMA_ADDONS, { mealTimes: ['breakfast'] }),
      makeItem('sehat-care-pharmacy', 'md-12', 'Steam Vaporizer Rub Balm', 'Gentle menthol eucalyptus chest balm for nighttime relief.', 260, IMAGES.pharmacy, 'Deals', PHARMA_SIZES, PHARMA_ADDONS, { mealTimes: ['midnight'] }),
    ],
  },
];

export const FLASH_DEALS: FlashDeal[] = [
  {
    id: 'deal-biryani',
    restaurantId: 'al-rehmat-biryani',
    restaurantName: 'Al-Rehmat Biryani',
    dishId: 'bd-1',
    title: 'Chicken Dum Biryani Combo',
    subtitle: 'With raita & chilled drink',
    image: IMAGES.biryani,
    originalPrice: 690,
    dealPrice: 490,
    discountBadge: '30% OFF',
    city: ACTIVE_MARKET.defaultCity,
    mealTimes: ['lunch', 'midnight'],
  },
  {
    id: 'deal-zinger',
    restaurantId: 'vehari-crunch',
    restaurantName: 'Crunch Craft Grill',
    dishId: 'ff-1',
    title: 'Crispy Zinger Meal Box',
    subtitle: 'Burger + fries + drink',
    image: IMAGES.burger,
    originalPrice: 740,
    dealPrice: 550,
    discountBadge: '25% OFF',
    city: ACTIVE_MARKET.defaultCity,
    mealTimes: ['lunch', 'midnight'],
  },
  {
    id: 'deal-pizza',
    restaurantId: 'crust-oven-vehari',
    restaurantName: 'OvenCraft Pizza',
    dishId: 'pz-1',
    title: 'Chicken Tikka Cheese Pizza',
    subtitle: 'Wood-fired medium crust',
    image: IMAGES.pizza,
    originalPrice: 1350,
    dealPrice: 990,
    discountBadge: '27% OFF',
    city: ACTIVE_MARKET.defaultCity,
    mealTimes: ['lunch', 'midnight'],
  },
  {
    id: 'deal-grocery',
    restaurantId: 'kisan-grocery-mart',
    restaurantName: 'Kisan Grocery Mart',
    dishId: 'gr-1',
    title: 'Monthly Pantry Essentials',
    subtitle: 'Rice, oil, lentils & spices',
    image: IMAGES.grocery,
    originalPrice: 1890,
    dealPrice: 1490,
    discountBadge: '21% OFF',
    city: ACTIVE_MARKET.defaultCity,
    mealTimes: ['breakfast', 'lunch'],
  },
  {
    id: 'deal-produce',
    restaurantId: 'green-basket-produce',
    restaurantName: 'Green Basket Fresh',
    dishId: 'fp-1',
    title: 'Weekly Sabzi Value Box',
    subtitle: '4kg farm-fresh vegetables',
    image: IMAGES.produce,
    originalPrice: 920,
    dealPrice: 690,
    discountBadge: '25% OFF',
    city: ACTIVE_MARKET.defaultCity,
    mealTimes: ['breakfast', 'lunch'],
  },
  {
    id: 'deal-cake',
    restaurantId: 'mithai-crumb-bakery',
    restaurantName: 'Mithai & Crumb Bakery',
    dishId: 'sb-1',
    title: 'Chocolate Fudge Cake Box',
    subtitle: 'Warm glossy ganache slice',
    image: IMAGES.dessert,
    originalPrice: 700,
    dealPrice: 520,
    discountBadge: '26% OFF',
    city: ACTIVE_MARKET.defaultCity,
    mealTimes: ['chai_snacks', 'midnight'],
  },
];

export const VEHARI_RIDERS = [
  { id: 'r1', name: 'Usman Tariq', phone: '0300-4128890', zone: 'Model Town', status: 'Active', completed: 142, rating: 4.9 },
  { id: 'r2', name: 'Hamza Saleem', phone: '0301-7782341', zone: 'Club Road', status: 'Active', completed: 118, rating: 4.8 },
  { id: 'r3', name: 'Zain Abbas', phone: '0306-5541902', zone: 'Sharqi Colony', status: 'On Delivery', completed: 96, rating: 4.8 },
  { id: 'r4', name: 'Bilal Raza', phone: '0321-6640182', zone: 'College Road', status: 'Offline', completed: 84, rating: 4.7 },
];

export const INITIAL_ORDERS: Order[] = [
  {
    id: 'ZD-4821',
    restaurantId: 'al-rehmat-biryani',
    restaurantName: 'Al-Rehmat Biryani & Desi Dastarkhwan',
    city: ACTIVE_MARKET.defaultCity,
    customerName: 'Ayesha Khan',
    customerPhone: '0300-5551234',
    address: 'House 14-B, Street 4, Model Town, Vehari',
    orderMode: 'delivery',
    status: 'picked_up',
    placedAt: '9:15 PM',
    placedTimestamp: Date.now() - 10 * 60 * 1000,
    etaMinutes: 12,
    etaClock: '9:42 PM',
    items: [
      {
        menuItemId: 'bd-1',
        name: 'Special Chicken Dum Biryani',
        image: IMAGES.biryani,
        qty: 2,
        unitPrice: 490,
        lineTotal: 980,
        sizeLabel: 'Small',
        addonLabels: ['Raita'],
      },
      {
        menuItemId: 'bd-8',
        name: 'Doodh Patti & Samosa Duo',
        image: IMAGES.margarita,
        qty: 1,
        unitPrice: 260,
        lineTotal: 260,
        sizeLabel: 'Small',
        addonLabels: [],
      },
    ],
    subtotal: 1240,
    deliveryFee: 0,
    discount: 248,
    total: 992,
    paymentMethod: 'Cash on Delivery',
    promoCode: 'WELCOME20',
    autoProgress: false,
  },
  {
    id: 'ZD-4824',
    restaurantId: 'kisan-grocery-mart',
    restaurantName: 'Kisan Daily Grocery Mart',
    city: ACTIVE_MARKET.defaultCity,
    customerName: 'Salman Tariq',
    customerPhone: '0304-9981122',
    address: 'Street 2, Club Road, Vehari',
    orderMode: 'delivery',
    status: 'delivered',
    placedAt: '6:10 PM',
    placedTimestamp: Date.now() - 180 * 60 * 1000,
    etaMinutes: 0,
    etaClock: '6:35 PM',
    items: [
      {
        menuItemId: 'gr-1',
        name: 'Monthly Pantry Essentials Bundle',
        image: IMAGES.grocery,
        qty: 1,
        unitPrice: 1490,
        lineTotal: 1490,
        sizeLabel: 'Small Pack',
        addonLabels: [],
      },
    ],
    subtotal: 1490,
    deliveryFee: 0,
    discount: 0,
    total: 1490,
    paymentMethod: 'Raast',
    autoProgress: false,
    riderRating: 5,
    storeRating: 5,
  },
  {
    id: 'ZD-4827',
    restaurantId: 'crust-oven-vehari',
    restaurantName: 'OvenCraft Artisan Pizza',
    city: ACTIVE_MARKET.defaultCity,
    customerName: 'Hina Fatima',
    customerPhone: '0333-4421009',
    address: 'College Road, Near Degree College, Vehari',
    orderMode: 'delivery',
    status: 'preparing',
    placedAt: '8:45 PM',
    placedTimestamp: Date.now() - 35 * 60 * 1000,
    etaMinutes: 18,
    etaClock: '9:08 PM',
    items: [
      {
        menuItemId: 'pz-1',
        name: 'Chicken Tikka Cheese Burst Pizza',
        image: IMAGES.pizza,
        qty: 1,
        unitPrice: 990,
        lineTotal: 990,
        sizeLabel: 'Medium',
        addonLabels: ['Extra Cheese'],
      },
    ],
    subtotal: 990,
    deliveryFee: 0,
    discount: 198,
    total: 792,
    paymentMethod: 'JazzCash',
    promoCode: 'WELCOME20',
    autoProgress: false,
  },
  {
    id: 'ZD-4829',
    restaurantId: 'sehat-care-pharmacy',
    restaurantName: 'Sehat Care Express Pharmacy',
    city: ACTIVE_MARKET.defaultCity,
    customerName: 'Faisal Mahmood',
    customerPhone: '0302-7765432',
    address: 'DHQ Colony, Block B, Vehari',
    orderMode: 'delivery',
    status: 'delivered',
    placedAt: '3:20 PM',
    placedTimestamp: Date.now() - 320 * 60 * 1000,
    etaMinutes: 0,
    etaClock: '3:38 PM',
    items: [
      {
        menuItemId: 'md-1',
        name: 'Home First-Aid Essentials Kit',
        image: IMAGES.pharmacy,
        qty: 1,
        unitPrice: 890,
        lineTotal: 890,
        sizeLabel: 'Standard Strip / Small',
        addonLabels: [],
      },
    ],
    subtotal: 890,
    deliveryFee: 0,
    discount: 0,
    total: 890,
    paymentMethod: 'EasyPaisa',
    autoProgress: false,
    riderRating: 5,
    storeRating: 4,
  },
];

export const INITIAL_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: 'msg-1',
    orderId: 'ZD-4821',
    sender: 'rider',
    text: 'Assalam-o-Alaikum! I have picked up your order from Al-Rehmat Biryani.',
    time: '9:26 PM',
  },
  {
    id: 'msg-2',
    orderId: 'ZD-4821',
    sender: 'rider',
    text: 'Passing Club Road chowk now, arriving in about 12 minutes.',
    time: '9:30 PM',
  },
];

/**
 * Format an amount in the active market's currency.
 * Named formatPKR historically; now market-aware (PK default unchanged
 * apart from "Rs 500" Intl styling). Prefer formatMoney in new code.
 */
export function formatPKR(amount: number): string {
  return formatMoney(amount);
}

export { formatMoney };

export function createStarterMenuForCuisine(
  restaurantId: string,
  cuisineLabel: string,
  coverImage: string
): MenuItem[] {
  const lower = cuisineLabel.toLowerCase();
  const secondaryImage = lower.includes('pizza')
    ? IMAGES.pizza
    : lower.includes('grocery')
    ? IMAGES.grocery
    : lower.includes('fruit') || lower.includes('veg')
    ? IMAGES.produce
    : lower.includes('med') || lower.includes('pharm')
    ? IMAGES.pharmacy
    : lower.includes('sweet') || lower.includes('baker')
    ? IMAGES.dessert
    : lower.includes('fast') || lower.includes('burger')
    ? IMAGES.burger
    : IMAGES.biryani;

  return [
    {
      id: `${restaurantId}-sig-1`,
      restaurantId,
      name: `Chef Special ${cuisineLabel.split('&')[0].trim()} Pack`,
      description: 'Freshly prepared signature item packed for fast doorstep delivery.',
      price: 790,
      image: coverImage,
      category: 'Popular',
      badge: 'New Launch',
      sizes: STANDARD_SIZES,
      addons: STANDARD_ADDONS,
    },
    {
      id: `${restaurantId}-deal-1`,
      restaurantId,
      name: 'Grand Opening Value Deal',
      description: 'Best-selling item paired with complimentary side and chilled drink.',
      price: 990,
      image: secondaryImage,
      category: 'Deals',
      badge: 'Save Rs. 200',
      sizes: STANDARD_SIZES,
      addons: STANDARD_ADDONS,
    },
  ];
}

export interface Size {
  id: number;
  name: string;
  description: string | null;
  unitsPerBoard: number;
  basePricePerBoard: number;
  imageUrl: string | null;
  sortOrder: number;
  active: boolean;
}

export interface Cut {
  id: number;
  name: string;
  description: string | null;
  sortOrder: number;
  active: boolean;
}

export interface BoardConfig {
  id: number;
  sizeId: number;
  cutId: number;
  unitsPerBoard: number;
  pricePerBoardOverride: number | null;
  active: boolean;
  size?: { id: number; name: string };
  cut?: { id: number; name: string };
}

export interface SizePack {
  id: number;
  sizeId: number;
  label: string;
  unitsCount: number;
  discountPercent: number;
  active: boolean;
  size?: { id: number; name: string };
}

export interface FlavorCategory {
  id: number;
  name: string;
  description: string | null;
  allowsFlavorSelection: boolean;
  sortOrder: number;
  active: boolean;
}

export interface PackPrice {
  id: number;
  sizePackId: number;
  categoryId: number;
  price: number;
  active: boolean;
  category?: { id: number; name: string };
}

export interface Flavor {
  id: number;
  name: string;
  description: string | null;
  categoryId: number | null;
  extraPricePerBoard: number;
  imageUrl: string | null;
  sortOrder: number;
  active: boolean;
  category?: { id: number; name: string } | null;
}

export interface QuantityTier {
  id: number;
  name: string;
  sizeId: number | null;
  minUnits: number;
  discountPercent: number;
  active: boolean;
  size?: { id: number; name: string } | null;
}

export interface StoreSettings {
  storeName: string;
  whatsappNumber: string;
  depositPercent: number;
  allowDeposit: boolean;
  allowFullPayment: boolean;
  pickupAddress: string;
  openingHours: string;
}

export interface CatalogResponse {
  sizes: Size[];
  cuts: Cut[];
  boardConfigs: BoardConfig[];
  sizePacks: SizePack[];
  packPrices: PackPrice[];
  flavorCategories: FlavorCategory[];
  flavors: Flavor[];
  quantityTiers: QuantityTier[];
  settings: StoreSettings | null;
}

export interface QuoteItem {
  flavorId: number;
  flavorName: string;
  boardsCount: number;
  unitsCount: number;
  boardPrice: number;
  lineTotal: number;
}

export interface QuoteResponse {
  sizeId: number;
  sizeName: string;
  cutId: number;
  cutName: string;
  packId: number;
  packLabel: string;
  categoryId: number;
  categoryName: string;
  allowsFlavorSelection: boolean;
  unitsPerBoard: number;
  requiredBoards: number;
  totalBoards: number;
  totalUnits: number;
  subtotal: number;
  discountPercent: number;
  discountAmount: number;
  totalAmount: number;
  depositPercent: number;
  depositAmount: number;
  amountToPay: number;
  items: QuoteItem[];
}

export type OrderStatus =
  | 'pending'
  | 'preparing'
  | 'ready'
  | 'delivered'
  | 'cancelled';

export type PaymentStatus = 'pending' | 'deposit_paid' | 'paid' | 'rejected';

export interface OrderItem {
  id: number;
  flavorId: number;
  flavorNameSnapshot: string;
  boardsCount: number;
  unitsCount: number;
  boardPriceSnapshot: number;
  lineTotal: number;
}

export interface Order {
  id: number;
  orderCode: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  deliveryType: 'pickup' | 'delivery';
  deliveryAddress: string | null;
  scheduledFor: string;
  basePreference: 'jamon' | 'queso' | null;
  notes: string | null;
  sizeId: number;
  sizeNameSnapshot: string;
  cutNameSnapshot: string | null;
  unitsPerBoardSnapshot: number;
  totalBoards: number;
  totalUnits: number;
  subtotal: number;
  discountAmount: number;
  totalAmount: number;
  paymentMode: 'deposit' | 'full';
  amountToPay: number;
  paidAmount: number;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  mpInitPoint: string | null;
  createdAt: string;
  items: OrderItem[];
}

export interface ProductionRow {
  key: string;
  flavorName: string;
  sizeName: string;
  totalBoards: number;
  totalUnits: number;
  ordersCount: number;
}

export interface SalesMetrics {
  todaySales: number;
  monthSales: number;
  totalCollected: number;
  pendingBalance: number;
  totalOrders: number;
  pendingOrders: number;
}

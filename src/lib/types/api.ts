export type ApiSuccess<T> = {
  success: true;
  data: T;
  message?: string;
};

export type ApiErrorBody = {
  success?: false;
  message?: string;
};

export type AuthUser = {
  _id: string;
  name: string;
  email: string;
  role: string;
  /** Teléfono de contacto — editable por el propio usuario */
  phone?: string | null;
  /** URL del avatar — de OAuth o upload propio */
  avatar?: string | null;
};

// Respuesta completa del Identity Decision Engine (POST /auth/login, GET /auth/google/callback)
export type IdentityDecisionResponse = {
  success: boolean;
  // Usuario básico
  user: { id: string; name: string; email: string; role: string };
  // Identidad
  identityStatus: string;     // CLIENT | EMPLOYEE | EMPLOYEE_WORKING | EMPLOYEE_OFF_SHIFT | ADMIN | OWNER | LOCKED | INACTIVE | PENDING_VERIFICATION
  identityStatusLabel: string;
  isEmployee: boolean;
  isAdmin: boolean;
  role: string;
  roleLabel: string;
  // Acceso
  canAccess: boolean;
  requiresAction: string | null;
  destination: string;
  destinationReason: string;
  // Mensajes
  blockMessage: { title?: string; message: string; [key: string]: unknown } | null;
  desktopAccessMessage: { title?: string; message?: string; shiftStart?: string; minutesUntilStart?: number } | null;
  // Tokens
  token: string;
  refreshToken: string;
  tokenExpiresIn: string;
  // Proveedor
  provider: string;
  providerVerified: boolean;
  lastLogin: string | null;
  // Sesión
  session: Record<string, unknown>;
  message?: string;
};

// ========== DTOs Públicos ==========
// Contratos normalizados entre backend y frontend

export type ProductActivePromotionDTO = {
  id: string;
  name: string;
  description?: string;
  audience?: "web" | "app" | "both";
  type: "PERCENT" | "FLAT" | "2X1" | "CUSTOM" | string;
  value: number;
  promoPrice: number | null;
  savingsPerUnit?: number;
};

export type ProductPublicDTO = {
  id: string;
  name: string;
  description: string;
  price: number;
  dynamicPrice: number;
  multiplierPrice?: number;
  pricingMultiplier?: number;
  activePromotion?: ProductActivePromotionDTO | null;
  image: string;
  type: "drink" | "food";
  drinkStyle: "author" | "classic";
  available: boolean;
  featured: boolean;
  category: string;
  tags: string[];
  dietaryRestrictions: DietaryRestriction[];
};

export type HomeFeaturedDTO = {
  headline: string;
  subtitle: string;
  badge: string;
  maxItems: number;
  productIds: string[];
  products: ProductPublicDTO[];
};

export type WebPillarIconKey = "bar" | "kitchen" | "cava" | "sweets";

export type WebScheduleDTO = {
  openHour: number;
  closeHour: number;
  scheduleSummary: string;
  openLabel: string;
  closedLabel: string;
  addressNote: string;
  whatsappPhone: string;
  whatsappLabel: string;
  clientWebUrl?: string;
};

export type WebPillarDTO = {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  href: string;
  iconKey: WebPillarIconKey;
  image: string;
  enabled: boolean;
};

export type WebShowcaseDTO = {
  business: {
    name: string;
    phone: string;
    address: string;
    openingHours: string;
    currencySymbol: string;
  };
  homeFeatured: HomeFeaturedDTO;
  webSchedule: WebScheduleDTO;
  webPillars: WebPillarDTO[];
  pos?: {
    suggestedTipPercent: number;
  };
};

export type DietaryRestriction = "vegan" | "vegetarian" | "gluten-free" | "dairy-free" | "nut-free" | "sugar-free";

export type MenuPublicDTO = {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  type: "drink" | "food" | "mixed";
  drinkStyle: "author" | "classic" | "mixed";
  featured: boolean;
  minPrice: number;
  maxPrice: number;
  categories: MenuCategoryPublicDTO[];
};

export type MenuCategoryPublicDTO = {
  id: string;
  name: string;
  description: string;
  image: string;
  order: number;
  products: MenuProductPublicDTO[];
};

export type MenuProductPublicDTO = {
  product: ProductPublicDTO;
  price: number | null;
  available: boolean;
  featured: boolean;
  order: number;
};

export type TablePublicDTO = {
  id: string;
  number: number;
  capacity: number;
  location: "indoor" | "outdoor" | "bar";
  status: TableStatus;
  currentSessionId: string | null;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  shape?: string;
};

export type TableStatus = "available" | "reserved" | "occupied" | "maintenance";

// ========== Legacy Types (para migración gradual) ==========
// ProductBrief se mantiene temporalmente para compatibilidad
// TODO: Migrar todos los consumidores a ProductPublicDTO

export type ProductBrief = {
  _id: string;
  name: string;
  description?: string;
  price?: number;
  type?: string;
  image?: string;
  available?: boolean;
  dynamicPrice?: number;
};

export type MenuCategory = {
  _id: string;
  name: string;

  products: Array<{
    available?: boolean;
    product?: ProductBrief | null;
  }>;
};

export type CartLine = {
  productId: string;
  name: string;
  quantity: number;
  notes: string;
  price: number;
  originalPrice?: number;
  promoType?: string;
  promoLabel?: string;
  promoName?: string;
};

export type PublicMenu = {
  _id: string;
  name: string;
  description?: string;
  type?: string;
  categories: MenuCategory[];
};

export type TableRow = {
  _id: string;
  number: number;
  capacity: number;
  status: string;
  location?: string;
  currentSessionId?: string | null;
};

export type RouletteDrinkRow = {
  _id: string;
  name: string;
  weight: number;
  color?: string;
  rarity?: string;
  probability?: number;
  active?: boolean;
  category?: string;
  product?: ProductBrief | null;
  /** Receta vinculada — adjuntada por el backend en /roulette/public */
  recipe?: {
    _id:        string;
    method?:    string;
    drinkStyle?: string;
    totalCost?: number;
    steps?: Array<{ stepNumber: number; instruction: string; time?: number }>;
    ingredients: Array<{ name: string; quantity: number; unit: string }>;
  } | null;
};

export type PromotionPublicDTO = {
  id: string;
  name: string;
  audience?: "web" | "app" | "both";
  description: string;
  image?: string;
  type: string;
  value: number;
  applicableProducts: Array<{
    id: string;
    name: string;
    price: number;
    image: string;
    available: boolean;
  }>;
  applicableCategories: string[];
  schedule: {
    daysOfWeek: string[];
    startTime: string;
    endTime: string;
    startDate: Date;
    endDate: Date;
  } | null;
  active: boolean;
};

export type OrderItemPublicDTO = {
  id: string | null;
  productId: string | null;
  menuId: string | null;
  name: string;
  quantity: number;
  price: number;
  type: string;
  status: string;
  notes: string;
};

export type OrderPublicDTO = {
  id: string | null;
  _id?: string;
  status: "pending" | "in-progress" | "completed" | "cancelled";
  sessionStatus: "open" | "closed" | string;
  table: string | null;
  sessionId: string | null;
  userId: string | null;
  notes: string;
  priority: string;
  items: OrderItemPublicDTO[];
  subtotal: number;
  discountTotal: number;
  discounts?: Array<{
    _id?: string | null;
    type: string;
    value: number;
    amount: number;
    reason: string;
    note?: string;
    promotionName?: string;
  }>;
  total: number;
  createdAt: string | null;
  updatedAt: string | null;
  closedAt: string | null;
};

/** @deprecated Usar OrderPublicDTO en nuevas integraciones. */
export type OrderResponse = OrderPublicDTO;

export type ReservationPublicDTO = {
  id: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  guests: number;
  startTime: string | null;
  endTime: string | null;
  tableId: string | null;
  table: {
    id: string | null;
    number: number | null;
    capacity: number | null;
    status: string | null;
    location: string | null;
  } | null;
  status: "pending" | "confirmed" | "seated" | "completed" | "cancelled" | "no-show" | string;
  notes: string;
  source: string;
  isVIP: boolean;
  deposit: number;
  tags: string[];
  guestDietaryRestrictions: string[];
  createdAt: string | null;
  updatedAt: string | null;
};

export type RealtimeOrderEvent = {
  event?: "order:created" | "order:update" | "order:updated" | "order:deleted";
  order: OrderPublicDTO;
};

export type RealtimeReservationEvent = {
  event?: "reservation:created" | "reservation:update" | "reservation:updated";
  reservation: ReservationPublicDTO;
};

import { z } from "zod";

/* =========================================================
   SCHEMAS ZOD — Bartender System
   Fuente única de validación para todos los endpoints
========================================================= */

/* ─────────────────── AUTH ─────────────────── */
export const loginSchema = z.object({
  email: z.string().email("Email inválido").toLowerCase(),
  password: z.string().min(6, "Mínimo 6 caracteres"),
});

export const registerSchema = z.object({
  name: z.string().min(2).max(50).trim(),
  email: z.string().email().toLowerCase(),
  password: z.string().min(6),
});

/* ─────────────────── USERS ─────────────────── */
const ROLES = ["admin", "bartender", "waiter", "cashier", "kitchen", "client"];
const SHIFTS = ["morning", "afternoon", "night", "event"];

export const createEmployeeSchema = z.object({
  name: z.string().min(2).max(50).trim(),
  email: z.string().email().toLowerCase(),
  password: z.string().min(6),
  role: z.enum(ROLES),
  shift: z.enum(SHIFTS).nullable().optional(),
  permissions: z.record(z.boolean()).optional().default({}),
});

export const assignShiftSchema = z.object({ shift: z.enum(SHIFTS) });
export const changePasswordSchema = z.object({ password: z.string().min(6) });
export const updateUserSchema = z.object({
  name: z.string().min(2).max(50).trim().optional(),
  email: z.string().email().optional(),
  phone: z.string().nullable().optional(),
  role: z.enum(ROLES).optional(),
  shift: z.enum(SHIFTS).nullable().optional(),
  station: z.string().max(80).trim().optional(),
  permissions: z.record(z.boolean()).optional(),
  isActive: z.boolean().optional(),
  schedule: z.any().optional(),
  hourlyRate: z.number().min(0).optional(),
  notes: z.string().optional(),
}).refine(
  (data) => Object.keys(data).length > 0,
  { message: "Debes enviar al menos un campo para actualizar" }
);

export const updatePermissionsSchema = z.object({
  permissions: z.record(z.boolean()),
});

/* ─────────────────── HELPERS MULTIPART / ZOD V4 ─────────────────── */
const numCoerce = (min = 0) =>
  z.preprocess((val) => {
    if (val === "" || val === null || val === undefined) return undefined;
    const n = Number(val);
    return Number.isFinite(n) ? n : val;
  }, z.number().min(min));

const boolCoerce = z.preprocess((val) => {
  if (typeof val === "boolean") return val;
  if (typeof val === "string") {
    const lower = val.trim().toLowerCase();
    if (lower === "true" || lower === "1") return true;
    if (lower === "false" || lower === "0") return false;
  }
  return val;
}, z.boolean());

const strArrayCoerce = z.preprocess((val) => {
  if (val === undefined || val === null || val === "") return [];
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) return parsed.map((v) => String(v).trim()).filter(Boolean);
      } catch {
        // Fallback a string único
      }
    }
    return trimmed ? [trimmed] : [];
  }
  return val;
}, z.array(z.string()));

const optionalImageUrl = z.preprocess(
  (val) => (val === null || val === undefined ? undefined : String(val).trim()),
  z.union([z.string().url(), z.literal(""), z.string().startsWith("/")]).optional()
);

/* ─────────────────── PRODUCTS ─────────────────── */
export const createProductSchema = z.object({
  name: z.string().min(2).max(100).trim(),
  description: z.string().max(300).optional().default(""),
  price: numCoerce(0),
  cost: numCoerce(0).optional().default(0),
  category: z.string().min(1).trim(),
  subcategory: z.string().optional().default(""),
  type: z.enum(["drink", "food"]),
  drinkStyle: z.enum(["author", "classic", ""]).optional(),
  available: boolCoerce.optional().default(true),
  isActiveForPOS: boolCoerce.optional().default(true),
  image: optionalImageUrl.default(""),
  imagePublicId: z.string().optional().default(""),
  gallery: z.array(z.object({
    url: z.string().min(1),
    publicId: z.string().optional().default(""),
    order: z.number().optional().default(0),
  })).optional(),
  featured: boolCoerce.optional().default(false),
  tags: strArrayCoerce.optional().default([]),
  dietaryRestrictions: strArrayCoerce.optional().default([]),
  preparationTime: numCoerce(0).optional().default(0),
  isAlcohol: boolCoerce.optional().default(false),
  stockImpact: boolCoerce.optional().default(true),
  hasRecipe: boolCoerce.optional().default(false),
});

export const updateProductSchema = createProductSchema.partial();

/* ─────────────────── INVENTORY ─────────────────── */
const UNITS = ["ml", "l", "g", "kg", "unit", "oz", "portion"];
const SECTORS = ["bar", "kitchen", "general"];
const LOCATIONS = ["bar", "kitchen", "storage"];

export const createInventorySchema = z.object({
  name: z.string().min(2).max(80).trim(),
  category: z.string().min(1).trim(),
  unit: z.enum(UNITS).optional().default("unit"),
  stock: numCoerce(0).optional().default(0),
  minStock: numCoerce(0).optional().default(5),
  maxStock: numCoerce(0).optional().default(100),
  cost: numCoerce(0).optional().default(0),
  supplier: z.string().optional().default(""),
  sector: z.enum(SECTORS).optional().default("general"),
  location: z.enum(LOCATIONS).optional().default("storage"),
  description: z.string().max(200).optional().default(""),
  isActive: boolCoerce.optional().default(true),
  image: optionalImageUrl.default(""),
  imagePublicId: z.string().optional().default(""),
});

export const updateInventorySchema = createInventorySchema.partial();

export const adjustStockSchema = z.object({
  amount: z.number().min(0, "amount no puede ser negativo"),
  type: z.enum(["add", "subtract", "waste", "adjustment"]),
  reason: z.string().optional().default(""),
});

/* ─────────────────── TABLES ─────────────────── */
export const createTableSchema = z.object({
  number: z.number().int().positive(),
  capacity: z.number().int().min(1),
  location: z.enum(["indoor", "outdoor", "bar"]).optional().default("indoor"),
  notes: z.string().optional().default(""),
  x: z.number().optional().default(0),
  y: z.number().optional().default(0),
  width: z.number().optional().default(120),
  height: z.number().optional().default(120),
  shape: z.enum(["rect", "circle", "square"]).optional().default("square"),
});

/* ─────────────────── ORDERS ─────────────────── */
export const createOrderSchema = z.object({
  table: z.string().min(1, "table es obligatorio"),
  sessionId: z.string().min(1, "sessionId es obligatorio"),
  items: z.array(z.object({
    product: z.string().optional(),
    menu: z.string().optional(),
    quantity: z.number().int().positive().optional().default(1),
    price: z.number().min(0).optional(), // Para menús o variantes con precio personalizado
    notes: z.string().optional().default(""),
    variantId: z.string().optional(),
    variantName: z.string().optional(),
    recipeId: z.string().optional(),
  })).refine((items) => items.length > 0 && items.some(item => item.product || item.menu), {
    message: "Debes agregar al menos un producto o menú",
  }),
  notes: z.string().optional().default(""),
  priority: z.enum(["low", "normal", "high"]).optional().default("normal"),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(["pending", "in-progress", "completed", "cancelled"]),
});

export const updateItemStatusSchema = z.object({
  status: z.enum(["pending", "preparing", "ready", "served", "cancelled"]),
});

/* ─────────────────── RESERVATIONS ─────────────────── */
export const createReservationSchema = z.object({
  customerName: z.string().min(2).trim(),
  customerPhone: z.string().min(6).trim(),
  customerEmail: z.string().email().optional().or(z.literal("")).default(""),
  startTime: z.string().datetime({ offset: true }).or(z.string().min(1)),
  endTime: z.string().datetime({ offset: true }).or(z.string().min(1)),
  guests: z.number().int().min(1),
  tableId: z.string().optional().nullable(),
  notes: z.string().optional().default(""),
  source: z.enum(["web", "app", "admin"]).optional().default("admin"),
  isVIP: z.boolean().optional().default(false),
  deposit: z.number().optional().default(0),
  date: z.string().optional(),
  preferredZone: z.string().optional(),
  guestDietaryRestrictions: z.array(
    z.union([
      z.string(),
      z.object({
        guestName: z.string(),
        restrictions: z.array(z.string()).default([]),
        notes: z.string().optional(),
      }),
    ])
  ).optional().default([]),
  tags: z.array(z.object({
    label: z.string().min(1),
    type: z.enum(["allergy", "diet", "preference", "vip", "other"]).optional().default("other"),
    priority: z.enum(["low", "medium", "high"]).optional().default("low"),
  })).optional().nullable().default([]),
});

/* ─────────────────── MENUS ─────────────────── */
const menuProductSchema = z.object({
  product: z.string().min(1, "Product ID is required"),
  price: z.number().min(0).optional().nullable(),
  available: z.boolean().optional().default(true),
  featured: z.boolean().optional().default(false),
  order: z.number().min(0).optional().default(0),
});

const menuCategorySchema = z.object({
  name: z.string().min(1).trim(),
  description: z.string().optional().default(""),
  image: z.string().optional().default(""),
  imagePublicId: z.string().optional().default(""),
  products: z.array(menuProductSchema).optional().default([]),
  order: z.number().min(0).optional().default(0),
});

export const createMenuSchema = z.object({
  name: z.string().min(2).trim(),
  description: z.string().optional().default(""),
  type: z.enum(["drink", "food", "mixed"]).optional().default("mixed"),
  active: z.boolean().optional().default(true),
  isPublic: z.boolean().optional().default(true),
  allowEmptyCategories: z.boolean().optional().default(false),
  categories: z.array(menuCategorySchema).optional().default([]),
  image: z.string().optional().default(""),
  imagePublicId: z.string().optional().default(""),
  color: z.string().optional().default("#f59e0b"),
  drinkStyle: z.enum(["author", "classic", "mixed"]).optional().default("mixed"),
  featured: z.boolean().optional().default(false),
  tags: z.array(z.string()).optional().default([]),
});

/* ─────────────────── DISCOUNTS ─────────────────── */
export const applyDiscountSchema = z.object({
  orderId: z.string().min(1).optional(),
  items: z.array(z.string().min(1)).optional().default([]),
  type: z.enum(["PERCENT", "FLAT"]),
  value: z.number().positive(),
  reason: z.enum(["WAIT_TIME", "QUALITY_ISSUE", "COMP", "EMPLOYEE", "OTHER"]),
  note: z.string().max(500).optional().default(""),
});

export const applyManualDiscountSchema = z.object({
  orderId: z.string().min(1),
  items: z
    .array(
      z.union([
        z.string().min(1),
        z.object({
          product: z.string().min(1),
          quantity: z.number().int().positive().optional(),
        }),
      ])
    )
    .optional()
    .default([]),
  type: z.enum(["PERCENT", "FLAT"]),
  value: z.number().positive(),
  reason: z.enum(["WAIT_TIME", "QUALITY_ISSUE", "COMP", "EMPLOYEE", "OTHER"]),
  note: z.string().max(500).optional().default(""),
});

/* ─────────────────── ROULETTE ─────────────────── */
const rouletteRarityEnum = z.enum(["COMMON", "RARE", "EPIC", "LEGENDARY"]);
const rouletteCategoryEnum = z.enum(["clasico", "autor", "sin alcohol", "shot", "premium", "general"]);

export const createRouletteDrinkSchema = z.object({
  product: z.string().optional().nullable(),
  name: z.string().min(2).trim(),
  weight: z.number().min(1).max(1000),
  rarity: rouletteRarityEnum.optional().default("COMMON"),
  pityThreshold: z.number().int().min(0).optional().default(0),
  active: z.boolean().optional().default(true),
  color: z.string().regex(/^#([0-9A-F]{3}){1,2}$/i, "Color HEX inválido").optional().default("#F0B429"),
  category: rouletteCategoryEnum.optional().default("general"),
  price: z.number().min(0).optional().default(0),
});

export const updateRouletteDrinkSchema = z.object({
  product: z.string().optional().nullable(),
  name: z.string().min(2).trim().optional(),
  weight: z.number().min(1).max(1000).optional(),
  rarity: rouletteRarityEnum.optional(),
  pityThreshold: z.number().int().min(0).optional(),
  active: z.boolean().optional(),
  color: z.string().regex(/^#([0-9A-F]{3}){1,2}$/i, "Color HEX inválido").optional(),
  category: rouletteCategoryEnum.optional(),
  price: z.number().min(0).optional(),
  displayOrder: z.number().int().min(0).optional(),
}).strict();

/* ─────────────────── PAYMENTS ─────────────────── */
export const createPaymentSchema = z.object({
  tableId: z.string().min(1, "tableId es obligatorio"),
  orderId: z.string().min(1, "orderId es obligatorio"),
  method: z.enum(["cash", "transfer"]),
  amountPaid: z.number().positive("amountPaid debe ser positivo").optional(),
  notes: z.string().max(500).optional().default(""),
}).refine(
  (data) => {
    if (data.method === "cash" && !data.amountPaid) {
      return false;
    }
    return true;
  },
  { message: "amountPaid es obligatorio para pagos en efectivo", path: ["amountPaid"] }
);

export const createSplitPaymentSchema = z.object({
  tableId: z.string().min(1, "tableId es obligatorio"),
  orderId: z.string().min(1, "orderId es obligatorio"),
  totalSplits: z.number().int().min(2, "totalSplits debe ser al menos 2"),
  method: z.enum(["cash", "transfer", "card"]),
  amounts: z.array(z.number().positive()).optional(),
}).refine(
  (data) => {
    if (data.amounts && data.amounts.length !== data.totalSplits) {
      return false;
    }
    return true;
  },
  { message: "La cantidad de montos debe coincidir con totalSplits", path: ["amounts"] }
);

export const createPartialPaymentSchema = z.object({
  tableId: z.string().min(1, "tableId es obligatorio"),
  orderId: z.string().min(1, "orderId es obligatorio"),
  method: z.enum(["cash", "transfer", "card"]),
  amount: z.number().positive("amount debe ser positivo"),
  amountPaid: z.number().positive("amountPaid debe ser positivo").optional(),
}).refine(
  (data) => {
    if (data.method === "cash" && !data.amountPaid) {
      return false;
    }
    return true;
  },
  { message: "amountPaid es obligatorio para pagos en efectivo", path: ["amountPaid"] }
);

export const createCardPaymentSchema = z.object({
  tableId: z.string().min(1, "tableId es obligatorio"),
  orderId: z.string().min(1, "orderId es obligatorio"),
  cardDetails: z.object({
    lastFour: z.string().length(4).regex(/^\d+$/, "lastFour debe ser 4 dígitos"),
    cardType: z.enum(["visa", "mastercard", "amex", "other"]).optional().default("other"),
    authorizationCode: z.string().optional(),
    terminalId: z.string().optional(),
  }),
  amount: z.number().positive().optional(),
});

export const refundPaymentSchema = z.object({
  reason: z.string().min(1, "reason es obligatorio"),
  amount: z.number().positive().optional(),
});

export const createSessionCheckoutSchema = z.object({
  tableId: z.string().min(1, "tableId es obligatorio"),
  sessionId: z.string().min(1, "sessionId es obligatorio"),
  method: z.enum(["cash", "transfer", "card", "split"]),
  maintenanceMinutes: z.number().int().min(1).max(120).optional().default(5),
  paymentDetails: z
    .object({
      amountPaid: z.number().positive().optional(),
      notes: z.string().max(500).optional(),
      device: z.string().optional(),
      totalSplits: z.number().int().min(2).max(20).optional(),
      cardDetails: z
        .object({
          lastFour: z.string().length(4).regex(/^\d+$/, "lastFour debe ser 4 dígitos"),
          cardType: z.enum(["visa", "mastercard", "amex", "other"]).optional().default("other"),
          authorizationCode: z.string().optional(),
          terminalId: z.string().optional(),
        })
        .optional(),
    })
    .optional()
    .default({}),
}).refine(
  (data) => {
    if (data.method === "cash" && !data.paymentDetails?.amountPaid) {
      return true;
    }
    if (data.method === "card" && !data.paymentDetails?.cardDetails?.lastFour) {
      return false;
    }
    return true;
  },
  {
    message: "lastFour de tarjeta es obligatorio para pagos con tarjeta",
    path: ["paymentDetails", "cardDetails", "lastFour"],
  }
);

import api from "../../../services/api";

export interface BusinessConfig {
  name: string;
  legalName: string;
  taxId: string;
  phone: string;
  address: string;
  currency: string;
  currencySymbol: string;
  currencyPosition: "before" | "after";
  logo: string | null;
  openingHours: string;
}

export interface PosConfig {
  suggestedTipPercent: number;
  taxPercent: number;
  taxIncluded: boolean;
  delayedOrderMinutesBar: number;
  delayedOrderMinutesKitchen: number;
  soundAlerts: boolean;
  allowZeroStockSale: boolean;
  autoPrintOrders: boolean;
}

export interface LoyaltyConfig {
  pointsPerCurrencyUnit: number;
  welcomeBonusPoints: number;
  pointsExpiryDays: number;
  isActive: boolean;
  minRedemptionPoints: number;
}

export interface HomeFeaturedConfig {
  headline: string;
  subtitle: string;
  badge: string;
  maxItems: number;
  productIds?: string[];
  products?: Array<Record<string, unknown>>;
}

export type WebPillarIconKey = "bar" | "kitchen" | "cava" | "sweets";

export interface WebScheduleConfig {
  openHour: number;
  closeHour: number;
  scheduleSummary: string;
  openLabel: string;
  closedLabel: string;
  addressNote: string;
  whatsappPhone: string;
  whatsappLabel: string;
  clientWebUrl: string;
}

export interface WebPillarItem {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  href: string;
  iconKey: WebPillarIconKey;
  image: string;
  enabled: boolean;
}

export interface WebShowcaseConfig {
  business: {
    name: string;
    phone: string;
    address: string;
    openingHours: string;
    currencySymbol: string;
  };
  homeFeatured: HomeFeaturedConfig;
  webSchedule: WebScheduleConfig;
  webPillars: WebPillarItem[];
}

export interface NotificationsConfig {
  soundEnabled: boolean;
  enableOrderAlerts: boolean;
  enableInventoryAlerts: boolean;
  enableReservationAlerts: boolean;
  enableRouletteAlerts: boolean;
  enableDelayedOrderAlerts: boolean;
  webhookEnabled: boolean;
  webhookUrl: string;
}

export interface SystemConfig {
  _id?: string;
  business: BusinessConfig;
  pos: PosConfig;
  loyalty: LoyaltyConfig;
  notifications?: NotificationsConfig;
  homeFeatured?: HomeFeaturedConfig;
  updatedAt?: string;
}

const unwrap = <T,>(res: unknown): T => {
  const rec = res as { data?: T } | null | undefined;
  return (rec?.data ?? res) as T;
};

export const getSystemConfig = async (): Promise<SystemConfig> => {
  const res = await api.get("/config");
  return unwrap(res);
};

export const updateSystemConfig = async (
  updates: Partial<SystemConfig>
): Promise<SystemConfig> => {
  const res = await api.put("/config", updates);
  return unwrap(res);
};

export const getHomeFeatured = async (): Promise<HomeFeaturedConfig> => {
  const res = await api.get("/config/home-featured");
  return unwrap(res);
};

export const updateHomeFeatured = async (
  data: Partial<HomeFeaturedConfig>
): Promise<HomeFeaturedConfig> => {
  const res = await api.put("/config/home-featured", data);
  return unwrap(res);
};

export const getWebShowcase = async (): Promise<WebShowcaseConfig> => {
  const res = await api.get("/config/web-showcase");
  return unwrap(res);
};

export const updateWebShowcase = async (payload: {
  homeFeatured?: Partial<HomeFeaturedConfig>;
  webSchedule?: Partial<WebScheduleConfig>;
  webPillars?: WebPillarItem[];
  business?: { address?: string; phone?: string };
}): Promise<WebShowcaseConfig> => {
  const res = await api.put("/config/web-showcase", payload);
  return unwrap(res);
};

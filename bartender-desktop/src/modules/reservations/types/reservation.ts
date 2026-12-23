export type ReservationStatus =
  | "pending"
  | "confirmed"
  | "seated"
  | "completed"
  | "cancelled"
  | "no-show";

export type ReservationSource = "web" | "app" | "admin";
export type TagType = "allergy" | "diet" | "preference" | "vip" | "other";
export type TagPriority = "low" | "medium" | "high";

export interface ReservationTag {
  label: string;
  type: TagType;
  priority: TagPriority;
}

export type DietaryRestrictionOption =
  | "vegan"
  | "vegetarian"
  | "gluten-free"
  | "dairy-free"
  | "nut-free"
  | "sugar-free"
  | "shellfish-free"
  | "kosher"
  | "halal"
  | "low-sodium"
  | "other";

export interface GuestDietaryRestriction {
  guestName: string;
  restrictions: DietaryRestrictionOption[];
  notes?: string;
}

export interface DietaryOptionDef {
  value: DietaryRestrictionOption;
  label: string;
  iconName: string;
  color: string;
}

export const DIETARY_OPTIONS: DietaryOptionDef[] = [
  { value: "vegan", label: "Vegano", iconName: "Leaf", color: "" },
  { value: "vegetarian", label: "Vegetariano", iconName: "Salad", color: "" },
  { value: "gluten-free", label: "Sin gluten", iconName: "WheatOff", color: "" },
  { value: "dairy-free", label: "Sin lácteos", iconName: "MilkOff", color: "" },
  { value: "nut-free", label: "Sin frutos secos", iconName: "CircleOff", color: "" },
  { value: "sugar-free", label: "Sin azúcar", iconName: "CandyOff", color: "" },
  { value: "shellfish-free", label: "Sin mariscos", iconName: "FishOff", color: "" },
  { value: "kosher", label: "Kosher", iconName: "Star", color: "" },
  { value: "halal", label: "Halal", iconName: "Moon", color: "" },
  { value: "low-sodium", label: "Bajo en sodio", iconName: "Droplets", color: "" },
  { value: "other", label: "Otra", iconName: "AlertTriangle", color: "" },
];

export interface ReservationTableRef {
  _id?: string;
  id?: string;
  number: number;
  capacity?: number;
  status?: string;
  location?: string;
}

export interface Reservation {
  _id?: string;
  id?: string;

  customerName: string;
  customerPhone: string;
  customerEmail?: string;

  startTime: string;
  endTime: string;

  dayKey?: string | null;
  timeSlot?: string | null;

  guests: number;

  tableId?: ReservationTableRef | string | null;
  table?: ReservationTableRef | null;

  status: ReservationStatus;

  isVIP?: boolean;
  deposit?: number;
  posSessionId?: string | null;

  notes?: string;
  tags?: ReservationTag[];
  guestDietaryRestrictions?: GuestDietaryRestriction[];

  source?: ReservationSource;
  isLocked?: boolean;
  seatedAt?: string | null;
  cancelledAt?: string | null;
  isActive?: boolean;
  durationMinutes?: number;

  createdAt?: string | null;
  updatedAt?: string | null;
}

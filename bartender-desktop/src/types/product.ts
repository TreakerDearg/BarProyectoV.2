import type { ProductRecipe } from "./productRecipe";

export interface Product {
  _id?: string;
  name: string;
  description: string;
  price: number;
  cost: number;
  category: string;
  subcategory?: string;
  type: "drink" | "food";
  drinkStyle?: "author" | "classic";
  image?: string;
  available: boolean;
  featured: boolean;
  tags: string[];
  dietaryRestrictions: ("vegan" | "vegetarian" | "gluten-free" | "dairy-free" | "nut-free" | "sugar-free")[];
  preparationTime: number;
  dynamicPrice?: number;
  multiplierPrice?: number;
  pricingMultiplier?: number;
  activePromotion?: {
    id: string;
    name: string;
    description?: string;
    audience?: "web" | "app" | "both";
    type: "PERCENT" | "FLAT" | "2X1" | "CUSTOM";
    value: number;
    promoPrice: number | null;
    savingsPerUnit?: number;
  } | null;
  createdAt?: string;
  updatedAt?: string;
  hasRecipe?: boolean;
  recipeId?: string;
  recipe?: ProductRecipe;
  menuIds?: string[];
}
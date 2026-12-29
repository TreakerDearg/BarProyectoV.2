import mongoose from "mongoose";
import Menu from "../models/Menu.js";
import Product from "../models/Product.js";
import Recipe from "../models/Recipe.js";
import InventoryItem from "../models/InventoryItem.js";
import Reward from "../models/Reward.js";
import Table from "../models/Table.js";
import Discount from "../models/Discount.js";
import Promotion from "../models/Promotion.js";
import SystemConfig from "../models/SystemConfig.js";
import ActivityLog from "../models/ActivityLog.js";
import { ok, badRequest } from "../utils/response.js";
import { logger } from "../config/logger.js";

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

async function restoreCollection(Model, items) {
  if (!Array.isArray(items) || items.length === 0) return 0;
  let count = 0;
  for (const item of items) {
    if (!item || !item._id || !isValidId(item._id)) continue;
    await Model.findByIdAndUpdate(item._id, item, { upsert: true, returnDocument: "after" });
    count += 1;
  }
  return count;
}

export const exportDatabaseBackup = async (req, res, next) => {
  try {
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
    const filename = `nebula-backup-${timestamp}.json`;

    const [
      menus,
      products,
      recipes,
      inventory,
      rewards,
      tables,
      discounts,
      promotions,
      config,
    ] = await Promise.all([
      Menu.find().lean(),
      Product.find().lean(),
      Recipe.find().lean(),
      InventoryItem.find().lean(),
      Reward.find().lean(),
      Table.find().lean(),
      Discount.find().lean(),
      Promotion.find().lean(),
      SystemConfig.findOne().lean(),
    ]);

    const backupData = {
      version: "4.0.0",
      system: "Bartender Control Center",
      exportedAt: new Date().toISOString(),
      exportedBy: req.user?.name || req.user?.email || "Admin",
      stats: {
        menusCount: menus.length,
        productsCount: products.length,
        recipesCount: recipes.length,
        inventoryCount: inventory.length,
        rewardsCount: rewards.length,
        tablesCount: tables.length,
        discountsCount: discounts.length,
        promotionsCount: promotions.length,
        hasConfig: Boolean(config),
      },
      data: {
        config: config || {},
        menus,
        products,
        recipes,
        inventory,
        rewards,
        tables,
        discounts,
        promotions,
      },
    };

    const jsonString = JSON.stringify(backupData, null, 2);

    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Content-Length", Buffer.byteLength(jsonString));

    await ActivityLog.create({
      userId: req.user?._id || req.user?.id || undefined,
      userName: req.user?.name || req.user?.email || "Admin",
      userRole: req.user?.role || "admin",
      activityType: "settings_updated",
      description: `Respaldo JSON descargado (${filename})`,
    }).catch(() => {});

    logger.info(`[Backup] Respaldo exportado exitosamente: ${filename}`);
    return res.send(jsonString);
  } catch (error) {
    logger.error("[Backup] Error al exportar respaldo:", error);
    next(error);
  }
};

export const getBackupStats = async (req, res, next) => {
  try {
    const [
      menusCount,
      productsCount,
      recipesCount,
      inventoryCount,
      rewardsCount,
      tablesCount,
      discountsCount,
      promotionsCount,
      configCount,
    ] = await Promise.all([
      Menu.countDocuments(),
      Product.countDocuments(),
      Recipe.countDocuments(),
      InventoryItem.countDocuments(),
      Reward.countDocuments(),
      Table.countDocuments(),
      Discount.countDocuments(),
      Promotion.countDocuments(),
      SystemConfig.countDocuments(),
    ]);

    const totalRecords =
      menusCount +
      productsCount +
      recipesCount +
      inventoryCount +
      rewardsCount +
      tablesCount +
      discountsCount +
      promotionsCount +
      configCount;

    return ok(res, {
      totalRecords,
      breakdown: {
        menus: menusCount,
        products: productsCount,
        recipes: recipesCount,
        inventory: inventoryCount,
        rewards: rewardsCount,
        tables: tablesCount,
        discounts: discountsCount,
        promotions: promotionsCount,
        config: configCount,
      },
      lastGeneratedAt: new Date().toISOString(),
    });
  } catch (error) {
    logger.error("[Backup] Error al obtener estadísticas de respaldo:", error);
    next(error);
  }
};

export const restoreDatabaseBackup = async (req, res, next) => {
  try {
    const { backup, collections } = req.body;
    if (!backup || !backup.data) {
      return badRequest(res, "Archivo de respaldo inválido o estructura dañada");
    }

    const allowed = Array.isArray(collections) && collections.length > 0
      ? new Set(collections)
      : new Set(["config", "menus", "products", "recipes", "inventory", "rewards", "tables", "discounts", "promotions"]);

    const { data } = backup;
    const restoredCounts = {
      config: 0,
      menus: 0,
      products: 0,
      recipes: 0,
      inventory: 0,
      rewards: 0,
      tables: 0,
      discounts: 0,
      promotions: 0,
    };

    if (allowed.has("config") && data.config && typeof data.config === "object" && Object.keys(data.config).length > 0) {
      const cfgCopy = { ...data.config };
      delete cfgCopy._id;
      await SystemConfig.findOneAndUpdate({}, { $set: cfgCopy }, { upsert: true, returnDocument: "after" });
      restoredCounts.config = 1;
    }

    if (allowed.has("menus")) restoredCounts.menus = await restoreCollection(Menu, data.menus);
    if (allowed.has("products")) restoredCounts.products = await restoreCollection(Product, data.products);
    if (allowed.has("recipes")) restoredCounts.recipes = await restoreCollection(Recipe, data.recipes);
    if (allowed.has("inventory")) restoredCounts.inventory = await restoreCollection(InventoryItem, data.inventory);
    if (allowed.has("rewards")) restoredCounts.rewards = await restoreCollection(Reward, data.rewards);
    if (allowed.has("tables")) restoredCounts.tables = await restoreCollection(Table, data.tables);
    if (allowed.has("discounts")) restoredCounts.discounts = await restoreCollection(Discount, data.discounts);
    if (allowed.has("promotions")) restoredCounts.promotions = await restoreCollection(Promotion, data.promotions);

    await ActivityLog.create({
      userId: req.user?._id || req.user?.id || undefined,
      userName: req.user?.name || req.user?.email || "Admin",
      userRole: req.user?.role || "admin",
      activityType: "settings_updated",
      description: `Restauración de respaldo completada (${Object.values(restoredCounts).reduce((a, b) => a + b, 0)} registros)`,
      metadata: restoredCounts,
    }).catch(() => {});

    logger.info(`[Backup] Restauración completada por usuario ${req.user?.id}`, restoredCounts);
    return ok(res, restoredCounts, "Restauración completada exitosamente");
  } catch (error) {
    logger.error("[Backup] Error durante la restauración:", error);
    next(error);
  }
};

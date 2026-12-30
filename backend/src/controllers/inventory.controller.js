import mongoose from "mongoose";
import InventoryItem from "../models/InventoryItem.js";
import Recipe from "../models/Recipe.js";
import { logger } from "../config/logger.js";
import { createNotificationAndEmit } from "../services/alertEngine.js";
import { deleteImage } from "../config/cloudinary.js";
import { extractUploadedFile } from "../middlewares/upload.js";
import {
  ok, created, badRequest, notFound,
} from "../utils/response.js";
import { getIO } from "../socket/index.js";

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);
const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/* =========================================================
   GET ALL (filtros + paginación)
========================================================= */
export const getInventory = async (req, res, next) => {
  try {
    const {
      category, search, sector, location, lowStock, isActive,
      page = 1, limit = 100,
    } = req.query;

    const filter = {};
    if (category && category !== "all") filter.category = category;
    if (sector   && sector   !== "all") filter.sector   = sector;
    if (location && location !== "all") filter.location = location;
    if (isActive !== undefined) filter.isActive = isActive === "true";
    if (search && String(search).trim()) {
      const rx = new RegExp(escapeRegex(String(search).trim()), "i");
      filter.$or = [{ name: rx }, { category: rx }, { supplier: rx }];
    }
    if (lowStock === "true") filter.$expr = { $lte: ["$stock", "$minStock"] };

    const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 500);
    const safePage = Math.max(Number(page) || 1, 1);
    const skip = (safePage - 1) * safeLimit;
    const [items, total] = await Promise.all([
      InventoryItem.find(filter).sort({ name: 1 }).skip(skip).limit(safeLimit).lean(),
      InventoryItem.countDocuments(filter),
    ]);
    return ok(res, items, "OK", {
      total,
      page: safePage,
      totalPages: Math.ceil(total / safeLimit),
    });
  } catch (error) { throw error; }
};

/* =========================================================
   GET ONE
========================================================= */
export const getInventoryItem = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return badRequest(res, "ID inválido");

    const item = await InventoryItem.findById(id).lean();
    if (!item) return notFound(res, "Item no encontrado");

    return ok(res, item);
  } catch (error) { throw error; }
};

/* =========================================================
   CREATE
========================================================= */
export const createInventoryItem = async (req, res, next) => {
  try {
    const { name, category, image, imagePublicId } = req.body;
    if (!name || !category) {
      return badRequest(res, "name y category son obligatorios");
    }

    // Procesar imagen opcional (permite URL directa sin exigir imagePublicId)
    let imageUrl = image || "";
    let imagePublicIdFinal = imagePublicId || "";

    if (req.file) {
      const uploaded = extractUploadedFile(req.file);
      imageUrl = uploaded.url;
      imagePublicIdFinal = uploaded.publicId;
      logger.info(`[Inventory] Imagen subida a Cloudinary: ${imagePublicIdFinal}`);
    }

    const item = await InventoryItem.create({
      ...req.body,
      name:     req.body.name.trim(),
      category: req.body.category.trim().toLowerCase(),
      image:    imageUrl,
      imagePublicId: imagePublicIdFinal,
    });

    // Emit socket event for inventory creation
    try {
      const io = getIO();
      if (io) {
        io.emit("inventory:created", { itemId: item._id, name: item.name });
      }
    } catch (socketError) {
      logger.error("[Inventory] Error emitting inventory:created event:", socketError);
    }

    logger.info(`[Inventory] Creado: ${item.name}`);
    return created(res, item, "Item creado correctamente");
  } catch (error) {
    logger.error("[Inventory] Error creando item:", error);
    throw error;
  }
};

/* =========================================================
   UPDATE
========================================================= */
export const updateInventoryItem = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return badRequest(res, "ID inválido");

    const ALLOWED = [
      "name", "description", "stock", "minStock", "maxStock",
      "unit", "cost", "supplier", "sector", "category", "location", "isActive",
      "image", "imagePublicId",
    ];

    const updates = Object.fromEntries(
      Object.entries(req.body).filter(([k]) => ALLOWED.includes(k))
    );

    if (updates.category) updates.category = updates.category.toLowerCase();

    if (req.file) {
      const existingItem = await InventoryItem.findById(id).lean();
      if (existingItem?.imagePublicId) {
        await deleteImage(existingItem.imagePublicId).catch((err) =>
          logger.error(`[Inventory] Error eliminando imagen anterior: ${err.message}`)
        );
      }
      const uploaded = extractUploadedFile(req.file);
      updates.image = uploaded.url;
      updates.imagePublicId = uploaded.publicId;
      logger.info(`[Inventory] Nueva imagen subida a Cloudinary: ${uploaded.publicId}`);
    } else if (updates.image === "") {
      const existingItem = await InventoryItem.findById(id).lean();
      if (existingItem?.imagePublicId) {
        await deleteImage(existingItem.imagePublicId).catch((err) =>
          logger.error(`[Inventory] Error eliminando imagen anterior: ${err.message}`)
        );
      }
      updates.imagePublicId = "";
    } else if (updates.image && !updates.imagePublicId) {
      updates.imagePublicId = "";
    }

    const updated = await InventoryItem.findByIdAndUpdate(
      id, updates, { returnDocument: "after", runValidators: true }
    ).lean();

    if (!updated) return notFound(res, "Item no encontrado");

    // Emit socket event for inventory update
    try {
      const io = getIO();
      if (io) {
        io.emit("inventory:updated", { itemId: updated._id, name: updated.name });
      }
    } catch (socketError) {
      logger.error("[Inventory] Error emitting inventory:updated event:", socketError);
    }

    logger.info(`[Inventory] Actualizado: ${updated.name}`);
    return ok(res, updated, "Item actualizado correctamente");
  } catch (error) {
    logger.error("[Inventory] Error actualizando item:", error);
    throw error;
  }
};

/* =========================================================
   DELETE
========================================================= */
export const deleteInventoryItem = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return badRequest(res, "ID inválido");

    const deleted = await InventoryItem.findByIdAndDelete(id);
    if (!deleted) return notFound(res, "Item no encontrado");

    // Eliminar imagen de Cloudinary si existe
    if (deleted.imagePublicId) {
      try {
        await deleteImage(deleted.imagePublicId);
      } catch (deleteError) {
        logger.error(`[Inventory] Error eliminando imagen: ${deleteError.message}`);
        // Continuar aunque falle la eliminación de la imagen
      }
    }

    logger.info(`[Inventory] Eliminado: ${deleted.name}`);
    return ok(res, null, "Item eliminado correctamente");
  } catch (error) { throw error; }
};

/* =========================================================
   ADJUST STOCK
========================================================= */
export const adjustStock = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { amount, type, reason } = req.body;

    if (!isValidId(id)) return badRequest(res, "ID inválido");

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount < 0) {
      return badRequest(res, "amount debe ser un número válido");
    }
    if (type !== "adjustment" && parsedAmount <= 0) {
      return badRequest(res, "amount debe ser mayor a 0");
    }

    if (!["add", "subtract", "waste", "adjustment"].includes(type)) {
      return badRequest(res, "type debe ser 'add', 'subtract', 'waste' o 'adjustment'");
    }

    const item = await InventoryItem.findById(id).select("+movements");
    if (!item) return notFound(res, "Item no encontrado");

    const prevStock = Number(item.stock || 0);
    let nextStock = prevStock;
    let movementType = "in";
    let movementQty = parsedAmount;

    if (type === "add") {
      nextStock = prevStock + parsedAmount;
      movementType = "in";
    } else if (type === "subtract") {
      nextStock = prevStock - parsedAmount;
      movementType = "out";
    } else if (type === "waste") {
      nextStock = prevStock - parsedAmount;
      movementType = "waste";
    } else {
      nextStock = parsedAmount;
      movementType = "adjustment";
      movementQty = Math.abs(nextStock - prevStock);
    }

    if (nextStock < 0) {
      return badRequest(res, `Stock insuficiente. Disponible: ${prevStock}`);
    }

    item.stock = nextStock;
    if (!Array.isArray(item.movements)) item.movements = [];
    item.movements.push({
      type: movementType,
      quantity: movementQty,
      reason: reason || (type === "waste" ? "Merma" : type === "adjustment" ? "Conteo físico" : ""),
      costAtMoment: item.cost,
    });

    await item.save();

    try {
      const io = getIO();
      if (io) {
        io.emit("inventory:stock_changed", { itemId: item._id, name: item.name, stock: item.stock });
      }
    } catch (socketError) {
      logger.error("[Inventory] Error emitting inventory:stock_changed event:", socketError);
    }

    if (item.stock <= (item.minStock ?? 0)) {
      const isEmpty = item.stock <= 0;
      void createNotificationAndEmit({
        type: isEmpty ? "error" : "warning",
        category: "inventory",
        title: isEmpty ? "Insumo sin stock" : "Insumo en nivel bajo",
        message: `${item.name}: ${item.stock} ${item.unit || ""} disponible(s) (mínimo ${item.minStock ?? 0}).`,
        priority: isEmpty ? "high" : "medium",
        link: "/inventory",
        meta: { itemId: String(item._id), stock: item.stock, minStock: item.minStock ?? 0 },
      });
    }

    logger.info(`[Inventory] Stock ajustado (${type}): ${item.name} (${prevStock} -> ${item.stock})`);
    return ok(res, item, "Stock actualizado correctamente");
  } catch (error) { throw error; }
};

/* =========================================================
   BULK RESTOCK — ingreso masivo de compras
========================================================= */
export const bulkRestock = async (req, res, next) => {
  try {
    const entries = Array.isArray(req.body?.items) ? req.body.items : [];
    if (entries.length === 0) {
      return badRequest(res, "Debes enviar al menos un insumo para reponer");
    }

    const updated = [];
    const errors = [];

    for (const entry of entries) {
      const id = entry?.id;
      const qty = Number(entry?.quantity ?? 0);
      const reason = entry?.reason || "Reposición masiva";

      if (!isValidId(id) || !Number.isFinite(qty) || qty <= 0) {
        errors.push({ id, reason: "ID o cantidad inválida" });
        continue;
      }

      const item = await InventoryItem.findById(id).select("+movements");
      if (!item) {
        errors.push({ id, reason: "Insumo no encontrado" });
        continue;
      }

      item.stock = Number(item.stock || 0) + qty;
      if (!Array.isArray(item.movements)) item.movements = [];
      item.movements.push({
        type: "in",
        quantity: qty,
        reason,
        costAtMoment: item.cost,
      });

      await item.save();
      updated.push({ _id: item._id, name: item.name, stock: item.stock });

      try {
        const io = getIO();
        if (io) {
          io.emit("inventory:stock_changed", { itemId: item._id, name: item.name, stock: item.stock });
        }
      } catch { /* ignore */ }
    }

    return ok(res, { updated, errors }, `${updated.length} insumo(s) repuestos`);
  } catch (error) { throw error; }
};

/* =========================================================
   GET CATEGORIES
========================================================= */
export const getInventoryCategories = async (req, res, next) => {
  try {
    const categories = await InventoryItem.distinct("category");
    return ok(res, categories.sort((a, b) => a.localeCompare(b)));
  } catch (error) { throw error; }
};

/* =========================================================
   STATS
========================================================= */
export const getInventoryStats = async (req, res, next) => {
  try {
    const [totalItems, stockData, lowStockItems, outOfStockItems, categories] = await Promise.all([
      InventoryItem.countDocuments(),
      InventoryItem.aggregate([{
        $group: { _id: null, totalStock: { $sum: "$stock" }, averageStock: { $avg: "$stock" } },
      }]),
      InventoryItem.countDocuments({ $expr: { $lte: ["$stock", "$minStock"] } }),
      InventoryItem.countDocuments({ stock: { $lte: 0 } }),
      InventoryItem.aggregate([
        { $group: { _id: "$category", count: { $sum: 1 } } },
        { $project: { name: "$_id", value: "$count", _id: 0 } },
        { $sort: { value: -1 } },
      ]),
    ]);

    return ok(res, {
      totalItems,
      totalStock:    stockData[0]?.totalStock   || 0,
      averageStock:  Math.round(stockData[0]?.averageStock || 0),
      lowStockItems,
      outOfStockItems,
      categories,
    });
  } catch (error) { throw error; }
};

/* =========================================================
   INVENTORY WITH PRODUCTS
========================================================= */
export const getInventoryWithProducts = async (req, res, next) => {
  try {
    const items = await InventoryItem.find().lean();
    const itemIds = items.map(i => i._id);
    
    const recipes = await Recipe.find({
      "ingredients.inventoryItem": { $in: itemIds }
    }).populate("product", "name price").lean();
    
    const itemRecipeMap = {};
    recipes.forEach(r => {
      r.ingredients.forEach(ing => {
        const itemId = ing.inventoryItem.toString();
        if (!itemRecipeMap[itemId]) {
          itemRecipeMap[itemId] = [];
        }
        itemRecipeMap[itemId].push({
          recipeId: r._id,
          productName: r.product?.name,
          productPrice: r.product?.price,
          quantity: ing.quantity,
          unit: ing.unit,
        });
      });
    });
    
    const itemsWithProducts = items.map(item => ({
      ...item,
      usedInRecipes: itemRecipeMap[item._id.toString()] || []
    }));
    
    return ok(res, itemsWithProducts);
  } catch (error) { throw error; }
};

/* =========================================================
   GET MOVEMENTS — expone el historial de un ítem
   Los movimientos tienen `select: false` en el modelo,
   por lo que debemos hacer select explícito.
========================================================= */
export const getInventoryMovements = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return badRequest(res, "ID inválido");

    const item = await InventoryItem.findById(id)
      .select("name movements")
      .lean();

    if (!item) return notFound(res, "Item no encontrado");

    // Ordenar movimientos del más reciente al más antiguo
    const movements = (item.movements || [])
      .slice()
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 200); // Limitar a los últimos 200

    return ok(res, { name: item.name, movements });
  } catch (error) { throw error; }
};

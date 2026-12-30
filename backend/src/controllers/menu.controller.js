import mongoose from "mongoose";
import Menu from "../models/Menu.js";
import Recipe from "../models/Recipe.js";
import InventoryItem from "../models/InventoryItem.js";
import Product from "../models/Product.js";
import { logger } from "../config/logger.js";
import { deleteImage } from "../config/cloudinary.js";
import { extractUploadedFile } from "../middlewares/upload.js";
import { unwrapMultipartJsonBody } from "../middlewares/validate.js";
import {
  ok,
  created,
  badRequest,
  notFound,
} from "../utils/response.js";
import { emitMenuEvent, MENU_EVENTS } from "../utils/socketEvents.js";
import { invalidateMenuCache, invalidateMenuCacheBySlug } from "../services/menuCacheService.js";
import {
  populateMenu,
  normalizeMenuPayload,
  validateMenu,
  calculateMenuPriceRange,
  determineDrinkStyle,
  generateSlug,
  validateImageFile,
} from "../services/menuBusinessService.js";

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

/* =========================================================
   AVAILABILITY CHECK (OPTIMIZADO)
========================================================= */
const checkAvailability = (recipe, inventoryMap) => {
  if (!recipe) return false;

  return recipe.ingredients.every((ing) => {
    const item = inventoryMap[ing.inventoryItem?.toString()];
    return item && item.stock >= ing.quantity;
  });
};

/* =========================================================
   GET ALL
========================================================= */
export const getMenus = async (req, res, next) => {
  try {
    const { type, active, drinkStyle, featured, tags, dietaryRestrictions, page = 1, limit = 20 } = req.query;

    const filter = {};
    if (type) filter.type = type;
    if (active !== undefined) filter.active = active === "true";
    if (drinkStyle) filter.drinkStyle = drinkStyle;
    if (featured !== undefined) filter.featured = featured === "true";
    if (tags) filter.tags = { $in: Array.isArray(tags) ? tags : [tags] };
    if (dietaryRestrictions) filter.dietaryRestrictions = { $in: Array.isArray(dietaryRestrictions) ? dietaryRestrictions : [dietaryRestrictions] };

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [menus, total] = await Promise.all([
      populateMenu(
        Menu.find(filter)
          .sort({ featured: -1, createdAt: -1 })
          .skip(skip)
          .limit(parseInt(limit))
      ).lean(),
      Menu.countDocuments(filter)
    ]);

    return ok(res, {
      data: menus,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    throw error;
  }
};

/* =========================================================
   CREATE
========================================================= */
export const createMenu = async (req, res, next) => {
  try {
    const body = unwrapMultipartJsonBody(req.body);
    //  NORMALIZACIÓN
    const normalized = normalizeMenuPayload(body);

    //  VALIDACIÓN
    const errorMsg = await validateMenu(normalized);
    if (errorMsg) return badRequest(res, errorMsg);

    //  VERIFICAR NOMBRE DUPLICADO
    const existingMenu = await Menu.findOne({ 
      name: { $regex: `^${normalized.name}$`, $options: 'i' } 
    });
    if (existingMenu) {
      return badRequest(res, "Ya existe un menú con este nombre");
    }

    // Procesar imagen: archivo multipart o URL directa
    if (req.file) {
      const uploaded = extractUploadedFile(req.file);
      normalized.image = uploaded.url;
      normalized.imagePublicId = uploaded.publicId;
      logger.info(`[Menu] Imagen subida via multer: ${normalized.imagePublicId}`);
    } else if (body.image) {
      normalized.image = body.image;
      normalized.imagePublicId = body.imagePublicId || "";
      logger.info(`[Menu] Imagen desde frontend: ${normalized.imagePublicId || 'URL directa'}`);
    }

    const menu = await Menu.create(normalized);

    const populated = await populateMenu(
      Menu.findById(menu._id)
    ).lean();

    logger.info(`[Menu] Creado: ${menu.name}`);

    emitMenuEvent(MENU_EVENTS.CREATED, populated);

    // Invalidate cache for the new menu
    await invalidateMenuCache(menu._id.toString());

    return created(res, populated, "Menú creado correctamente");
  } catch (error) {
    logger.error("[Menu] Error creando menú:", error);
    throw error;
  }
};

/* =========================================================
   UPDATE
========================================================= */
export const updateMenu = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return badRequest(res, "ID inválido");
    }

    const body = unwrapMultipartJsonBody(req.body);
    const normalized = normalizeMenuPayload(body);

    const errorMsg = await validateMenu(normalized);
    if (errorMsg) return badRequest(res, errorMsg);

    //  VERIFICAR NOMBRE DUPLICADO (excluyendo el menú actual)
    if (normalized.name) {
      const existingMenu = await Menu.findOne({ 
        name: { $regex: `^${normalized.name}$`, $options: 'i' },
        _id: { $ne: req.params.id }
      });
      if (existingMenu) {
        return badRequest(res, "Ya existe un menú con este nombre");
      }
    }

    // Procesar imagen: archivo multipart o URL directa / limpieza
    if (req.file) {
      const existingMenu = await Menu.findById(req.params.id).lean();
      if (existingMenu?.imagePublicId) {
        await deleteImage(existingMenu.imagePublicId).catch((err) =>
          logger.error(`[Menu] Error eliminando imagen anterior: ${err.message}`)
        );
      }
      const uploaded = extractUploadedFile(req.file);
      normalized.image = uploaded.url;
      normalized.imagePublicId = uploaded.publicId;
      logger.info(`[Menu] Imagen subida via multer: ${uploaded.publicId}`);
    } else if (body.image !== undefined) {
      const existingMenu = await Menu.findById(req.params.id).lean();
      if (body.image === "") {
        if (existingMenu?.imagePublicId) {
          await deleteImage(existingMenu.imagePublicId).catch((err) =>
            logger.error(`[Menu] Error eliminando imagen anterior: ${err.message}`)
          );
        }
        normalized.image = "";
        normalized.imagePublicId = "";
      } else {
        normalized.image = body.image;
        normalized.imagePublicId =
          body.imagePublicId !== undefined
            ? body.imagePublicId
            : existingMenu?.image === body.image
              ? existingMenu.imagePublicId || ""
              : "";
      }
      logger.info(`[Menu] Imagen actualizada desde frontend: ${normalized.imagePublicId || 'URL directa'}`);
    }

    const updated = await populateMenu(
      Menu.findByIdAndUpdate(req.params.id, normalized, {
        returnDocument: "after",
        runValidators: true,
      })
    ).lean();

    if (!updated) return notFound(res, "Menú no encontrado");

    logger.info(`[Menu] Actualizado: ${updated.name}`);

    emitMenuEvent(MENU_EVENTS.UPDATED, updated);

    // Invalidate cache for the updated menu
    await invalidateMenuCache(req.params.id);
    if (updated.slug) {
      await invalidateMenuCacheBySlug(updated.slug);
    }

    return ok(res, updated, "Menú actualizado correctamente");
  } catch (error) {
    logger.error("[Menu] Error actualizando menú:", error);
    throw error;
  }
};

/* =========================================================
   DELETE
========================================================= */
export const deleteMenu = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return badRequest(res, "ID inválido");
    }

    const deleted = await Menu.findByIdAndDelete(req.params.id);

    if (!deleted) return notFound(res, "Menú no encontrado");

    // Eliminar imagen de Cloudinary si existe
    if (deleted.imagePublicId) {
      try {
        await deleteImage(deleted.imagePublicId);
      } catch (deleteError) {
        logger.error(`[Menu] Error eliminando imagen: ${deleteError.message}`);
        // Continuar aunque falle la eliminación de la imagen
      }
    }

    logger.info(`[Menu] Eliminado: ${deleted.name}`);

    emitMenuEvent(MENU_EVENTS.DELETED, { id: deleted._id });

    // Invalidate cache for the deleted menu
    await invalidateMenuCache(req.params.id);
    if (deleted.slug) {
      await invalidateMenuCacheBySlug(deleted.slug);
    }

    return ok(res, null, "Menú eliminado correctamente");
  } catch (error) {
    throw error;
  }
};

/* =========================================================
   GET PUBLIC MENU (OPTIMIZADO PRO)
========================================================= */
export const getPublicMenu = async (req, res, next) => {
  try {
    const { type, hideUnavailable = "false", featured, tags, page = 1, limit = 20 } = req.query;

    const filter = { active: true, isPublic: true };
    if (type) filter.type = type;
    if (featured !== undefined) filter.featured = featured === "true";
    if (tags) filter.tags = { $in: Array.isArray(tags) ? tags : [tags] };

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [menus, total] = await Promise.all([
      populateMenu(
        Menu.find(filter)
          .sort({ featured: -1, createdAt: -1 })
          .skip(skip)
          .limit(parseInt(limit))
      ),
      Menu.countDocuments(filter)
    ]);

    const productIds = menus.flatMap((m) =>
      m.categories.flatMap((c) =>
        c.products.map((p) => p.product?._id).filter(Boolean)
      )
    );

    const recipes = await Recipe.find({
      product: { $in: productIds },
    }).lean();

    const ingredientIds = recipes.flatMap((r) =>
      r.ingredients.map((i) => i.inventoryItem)
    );

    const inventoryItems = await InventoryItem.find({
      _id: { $in: ingredientIds },
    }).lean();

    const recipeMap = Object.fromEntries(
      recipes.map((r) => [r.product.toString(), r])
    );

    const inventoryMap = Object.fromEntries(
      inventoryItems.map((i) => [i._id.toString(), i])
    );

    const result = menus.map((menu) => {
      const m = menu.toObject();

      m.categories = m.categories.map((cat) => {
        let products = cat.products.map((p) => {
          const productId = p.product?._id?.toString();

          const available =
            p.available &&
            checkAvailability(recipeMap[productId], inventoryMap);

          // Calculate missing ingredients if not available
          const missingIngredients = available ? [] :
            recipeMap[productId]?.ingredients
              .filter((i) => !i.inventoryItem || i.inventoryItem.stock < i.quantity)
              .map((i) => ({
                name: i.inventoryItem?.name || "Desconocido",
                required: i.quantity,
                available: i.inventoryItem?.stock || 0,
                unit: i.unit,
              })) || [];

          return { ...p, available, missingIngredients };
        });

        if (hideUnavailable === "true") {
          products = products.filter((p) => p.available);
        }

        return { ...cat, products };
      });

      return m;
    });

    return ok(res, {
      data: result,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    throw error;
  }
};

/* =========================================================
   GET ONE MENU BY ID
========================================================= */
export const getMenuById = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return badRequest(res, "ID inválido");
    }

    const menu = await populateMenu(
      Menu.findById(req.params.id)
    ).lean();

    if (!menu) {
      return notFound(res, "Menú no encontrado");
    }

    return ok(res, menu);
  } catch (error) {
    throw error;
  }
};

/* =========================================================
   GET MENU BY SLUG (PUBLIC)
========================================================= */
export const getMenuBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;

    if (!slug) {
      return badRequest(res, "Slug es requerido");
    }

    const menu = await populateMenu(
      Menu.findOne({ slug, active: true, isPublic: true })
    ).lean();

    if (!menu) {
      return notFound(res, "Menú no encontrado");
    }

    return ok(res, menu);
  } catch (error) {
    throw error;
  }
};

/* =========================================================
   GET FEATURED MENUS
========================================================= */
export const getFeaturedMenus = async (req, res, next) => {
  try {
    const { limit = 6 } = req.query;

    const menus = await populateMenu(
      Menu.find({ active: true, isPublic: true, featured: true })
        .sort({ featured: -1, createdAt: -1 })
        .limit(parseInt(limit))
    ).lean();

    return ok(res, menus);
  } catch (error) {
    throw error;
  }
};

/* =========================================================
   SEARCH MENUS
========================================================= */
export const searchMenus = async (req, res, next) => {
  try {
    const { q, type, page = 1, limit = 20 } = req.query;

    if (!q) {
      return badRequest(res, "Query es requerido");
    }

    const filter = {
      active: true,
      isPublic: true,
      $or: [
        { name: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
        { tags: { $regex: q, $options: 'i' } },
      ]
    };

    if (type) filter.type = type;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [menus, total] = await Promise.all([
      populateMenu(
        Menu.find(filter)
          .sort({ featured: -1, createdAt: -1 })
          .skip(skip)
          .limit(parseInt(limit))
      ).lean(),
      Menu.countDocuments(filter)
    ]);

    return ok(res, {
      data: menus,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    throw error;
  }
};
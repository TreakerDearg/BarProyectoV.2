import mongoose from "mongoose";
import Product from "../models/Product.js";
import Recipe  from "../models/Recipe.js";
import Order   from "../models/Order.js";
import { logger } from "../config/logger.js";
import { uploadImage, deleteImage, uploadMultipleImages } from "../config/cloudinary.js";
import {
  ok, created, badRequest, notFound, conflict, serverError,
} from "../utils/response.js";
import {
  calculateProductsPricingMap,
  calculateProductPricingBreakdown,
} from "../utils/pricingEngine.js";
import { emitProductEvent, PRODUCT_EVENTS } from "../utils/socketEvents.js";
import { toProductListPublicDTO, toProductPublicDTO } from "../mappers/product.mapper.js";

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

/* =========================================================
   GET ALL PRODUCTS (ADMIN - Retorna modelo completo)
========================================================= */
export const getProducts = async (req, res, next) => {
  try {
    const { type, category, available, isActiveForPOS, search, tags, featured, drinkStyle, dietaryRestrictions } = req.query;

    const filter = {};
    if (type)           filter.type           = type;
    if (category)       filter.category       = category;
    if (featured)       filter.featured       = featured === "true";
    if (isActiveForPOS) filter.isActiveForPOS = isActiveForPOS === "true";
    if (available !== undefined) filter.available = available === "true";
    if (tags)  filter.tags  = { $in: tags.split(",").map((t) => t.trim()) };
    if (search) filter.$text = { $search: search };
    if (drinkStyle) filter.drinkStyle = drinkStyle;
    if (dietaryRestrictions) filter.dietaryRestrictions = { $in: dietaryRestrictions.split(",").map((t) => t.trim()) };

    const products = await Product.find(filter).sort({ createdAt: -1 }).lean();

    const productIds = products.map((p) => p._id);
    const recipes = productIds.length > 0
      ? await Recipe.find({ product: { $in: productIds } })
          .populate("ingredients.inventoryItem", "name unit cost stock")
          .lean()
      : [];

    const recipeByProduct = new Map();
    for (const r of recipes) {
      const pid = r.product?.toString();
      if (!pid) continue;
      if (!recipeByProduct.has(pid) || r.isPrimary !== false) {
        recipeByProduct.set(pid, r);
      }
    }

    const { pricingMap } = await calculateProductsPricingMap(products);

    const productsWithDynamicPrice = products.map((p) => {
      const pid = p._id?.toString();
      const pricing = pricingMap.get(pid);
      const rec = pid ? recipeByProduct.get(pid) : null;
      return {
        ...p,
        hasRecipe: Boolean(rec || p.hasRecipe),
        recipeId: rec?._id?.toString() || p.recipeId || undefined,
        recipe: rec
          ? {
              _id: rec._id,
              ingredients: (rec.ingredients || []).map((ing) => ({
                name: ing.inventoryItem?.name || "Insumo",
                quantity: ing.quantity,
                unit: ing.unit || ing.inventoryItem?.unit || "unit",
              })),
              preparationTime: Array.isArray(rec.steps)
                ? Math.round(rec.steps.reduce((acc, s) => acc + Number(s.time || 30), 0) / 60)
                : undefined,
            }
          : p.recipe,
        dynamicPrice: pricing?.finalPrice ?? p.price,
        multiplierPrice: pricing?.multiplierPrice ?? p.price,
        pricingMultiplier: pricing?.multiplier ?? 1,
        activePromotion: pricing?.activePromotion ?? null,
      };
    });

    return ok(res, productsWithDynamicPrice);
  } catch (error) { throw error; }
};

/* =========================================================
   GET PUBLIC PRODUCTS (CLIENTE - Retorna DTO público)
========================================================= */
export const getPublicProducts = async (req, res, next) => {
  try {
    const {
      type, category, available, featured, tags, drinkStyle, dietaryRestrictions, audience,
    } = req.query;

    const filter = { isActiveForPOS: true };
    if (type)           filter.type           = type;
    if (category)       filter.category       = category;
    if (featured)       filter.featured       = featured === "true";
    if (available !== undefined) filter.available = available === "true";
    if (tags)  filter.tags  = { $in: tags.split(",").map((t) => t.trim()) };
    if (drinkStyle) filter.drinkStyle = drinkStyle;
    if (dietaryRestrictions) filter.dietaryRestrictions = { $in: dietaryRestrictions.split(",").map((t) => t.trim()) };

    const products = await Product.find(filter).sort({ featured: -1, name: 1 }).lean();

    const audienceScope = audience === "app" || audience === "web" ? audience : null;
    const { pricingMap } = await calculateProductsPricingMap(products, { audience: audienceScope });

    const publicProducts = toProductListPublicDTO(products, pricingMap);

    return ok(res, publicProducts);
  } catch (error) { throw error; }
};

/* =========================================================
   GET ONE
========================================================= */
export const getProduct = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) return badRequest(res, "ID inválido");

    const product = await Product.findById(req.params.id).lean();
    if (!product) return notFound(res, "Producto no encontrado");

    const pricing = await calculateProductPricingBreakdown(product);
    const rec = await Recipe.findOne({ product: product._id })
      .sort({ isPrimary: -1 })
      .populate("ingredients.inventoryItem", "name unit cost stock")
      .lean();

    return ok(res, {
      ...product,
      hasRecipe: Boolean(rec || product.hasRecipe),
      recipeId: rec?._id?.toString() || product.recipeId || undefined,
      recipe: rec
        ? {
            _id: rec._id,
            ingredients: (rec.ingredients || []).map((ing) => ({
              name: ing.inventoryItem?.name || "Insumo",
              quantity: ing.quantity,
              unit: ing.unit || ing.inventoryItem?.unit || "unit",
            })),
          }
        : product.recipe,
      dynamicPrice: pricing.finalPrice,
      multiplierPrice: pricing.multiplierPrice,
      pricingMultiplier: pricing.multiplier,
      activePromotion: pricing.activePromotion,
    });
  } catch (error) { throw error; }
};

/* =========================================================
   CREATE
========================================================= */
export const createProduct = async (req, res, next) => {
  try {
    const { name, price, type, category, image, imagePublicId, gallery } = req.body;

    if (!name || price === undefined || !type || !category) {
      return badRequest(res, "name, price, type y category son obligatorios");
    }

    const exists = await Product.findOne({ name: name.trim().toLowerCase() });
    if (exists) return conflict(res, "El producto ya existe");

    // Validación de consistencia de imagen (image ↔ imagePublicId)
    if (image && !imagePublicId) {
      return badRequest(res, "Se requiere imagePublicId cuando se proporciona una imagen");
    }
    if (imagePublicId && !image) {
      return badRequest(res, "Se requiere image URL cuando se proporciona imagePublicId");
    }

    // Validación de estructura de galería
    if (gallery && Array.isArray(gallery)) {
      for (const item of gallery) {
        if (!item.url || !item.publicId) {
          return badRequest(res, "Cada item de galería debe tener url y publicId");
        }
      }
    }

    // Procesar imagen principal si se proporciona (ya subida por multer-storage-cloudinary)
    let imageUrl = image || null;
    let imagePublicIdFinal = imagePublicId || null;

    if (req.files && req.files.image) {
      const imageFile = Array.isArray(req.files.image) ? req.files.image[0] : req.files.image;
      imageUrl = imageFile.secure_url || imageFile.path;
      imagePublicIdFinal = imageFile.public_id;
      logger.info(`[Product] Imagen principal subida a Cloudinary: ${imagePublicIdFinal}`);
    }

    // Procesar galería de imágenes si se proporciona (ya subida por multer-storage-cloudinary)
    let galleryFinal = gallery || [];

    if (req.files && req.files.gallery) {
      const galleryFiles = Array.isArray(req.files.gallery) ? req.files.gallery : [req.files.gallery];
      galleryFinal = galleryFiles.map((f, index) => ({
        url: f.secure_url || f.path,
        publicId: f.public_id,
        order: index,
      }));
      logger.info(`[Product] Galería de ${galleryFiles.length} imágenes subida a Cloudinary`);
    }

    const product = await Product.create({
      ...req.body,
      image: imageUrl,
      imagePublicId: imagePublicIdFinal,
      gallery: galleryFinal,
    });
    
    // 🔥 Verificamos si ya existe una receta para marcar hasRecipe
    const recipe = await Recipe.findOne({ product: product._id });
    if (recipe) {
      product.hasRecipe = true;
      product.cost = recipe.totalCost || 0;
      await product.save();
    }

    logger.info(`[Product] Creado: ${product.name}`);

    emitProductEvent(PRODUCT_EVENTS.CREATED, product);

    return created(res, product, "Producto creado correctamente");
  } catch (error) {
    logger.error("[Product] Error creando producto:", error);
    throw error;
  }
};

/* =========================================================
   UPDATE
========================================================= */
export const updateProduct = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) return badRequest(res, "ID inválido");

    const ALLOWED = [
      "name", "description", "price", "cost", "category", "subcategory",
      "type", "available", "isActiveForPOS", "image", "imagePublicId",
      "gallery", "featured",
      "tags", "preparationTime", "hasRecipe", "isAlcohol", "stockImpact",
      "drinkStyle",
    ];

    const updates = Object.fromEntries(
      Object.entries(req.body).filter(([k]) => ALLOWED.includes(k))
    );

    if (Object.keys(updates).length === 0) {
      return badRequest(res, "No hay campos válidos para actualizar");
    }

    // Validación de consistencia de imagen (image ↔ imagePublicId)
    if (updates.image !== undefined) {
      if (updates.image && !updates.imagePublicId) {
        return badRequest(res, "Se requiere imagePublicId cuando se proporciona una imagen");
      }
      if (updates.imagePublicId && !updates.image) {
        return badRequest(res, "Se requiere image URL cuando se proporciona imagePublicId");
      }
    }

    // Validación de estructura de galería
    if (updates.gallery && Array.isArray(updates.gallery)) {
      for (const item of updates.gallery) {
        if (!item.url || !item.publicId) {
          return badRequest(res, "Cada item de galería debe tener url y publicId");
        }
      }
    }

    // Manejar actualización de imagen principal (ya subida por multer-storage-cloudinary)
    if (req.files && req.files.image) {
      try {
        const existingProduct = await Product.findById(req.params.id);
        if (existingProduct?.imagePublicId) {
          await deleteImage(existingProduct.imagePublicId);
          logger.info(`[Product] Imagen principal anterior eliminada: ${existingProduct.imagePublicId}`);
        }

        const imageFile = Array.isArray(req.files.image) ? req.files.image[0] : req.files.image;
        updates.image = imageFile.secure_url || imageFile.path;
        updates.imagePublicId = imageFile.public_id;
        logger.info(`[Product] Nueva imagen principal subida a Cloudinary: ${imageFile.public_id}`);
      } catch (uploadError) {
        logger.error("[Product] Error actualizando imagen principal:", uploadError);
        logger.error("[Product] Detalles del error:", {
          message: uploadError.message,
          stack: uploadError.stack,
        });
        // Continuar sin actualizar imagen si falla
      }
    }

    // Manejar actualización de galería (ya subida por multer-storage-cloudinary)
    if (req.files && req.files.gallery) {
      try {
        const existingProduct = await Product.findById(req.params.id);

        // Eliminar imágenes anteriores de la galería
        if (existingProduct?.gallery?.length > 0) {
          for (const item of existingProduct.gallery) {
            try {
              await deleteImage(item.publicId);
            } catch (deleteError) {
              logger.error(`[Product] Error eliminando imagen de galería: ${deleteError.message}`);
            }
          }
        }

        const galleryFiles = Array.isArray(req.files.gallery) ? req.files.gallery : [req.files.gallery];
        updates.gallery = galleryFiles.map((f, index) => ({
          url: f.secure_url || f.path,
          publicId: f.public_id,
          order: index,
        }));
        logger.info(`[Product] Galería de ${galleryFiles.length} imágenes actualizada en Cloudinary`);
      } catch (uploadError) {
        logger.error("[Product] Error actualizando galería:", uploadError);
        logger.error("[Product] Detalles del error:", {
          message: uploadError.message,
          stack: uploadError.stack,
        });
        // Continuar sin actualizar galería si falla
      }
    }

    const updated = await Product.findByIdAndUpdate(
      req.params.id, updates, { returnDocument: "after", runValidators: true }
    ).lean();

    if (!updated) return notFound(res, "Producto no encontrado");

    logger.info(`[Product] Actualizado: ${updated.name}`);

    emitProductEvent(PRODUCT_EVENTS.UPDATED, updated);

    return ok(res, updated, "Producto actualizado");
  } catch (error) {
    logger.error("[Product] Error actualizando producto:", error);
    throw error;
  }
};

/* =========================================================
   DELETE
========================================================= */
export const deleteProduct = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) return badRequest(res, "ID inválido");

    const product = await Product.findById(req.params.id);
    if (!product) return notFound(res, "Producto no encontrado");

    const relatedOrders = await Order.countDocuments({
      "items.product": product._id,
    });

    if (relatedOrders > 0) {
      product.available = false;
      product.isActiveForPOS = false;
      await product.save();

      logger.info(`[Product] Desactivado por referencias históricas: ${product.name}`);

      emitProductEvent(PRODUCT_EVENTS.UPDATED, product);
      emitProductEvent(PRODUCT_EVENTS.AVAILABILITY_CHANGED, { id: product._id, available: product.available });

      return ok(
        res,
        product,
        "Producto desactivado (tiene órdenes históricas relacionadas)"
      );
    }

    // Eliminar imágenes de Cloudinary antes de eliminar el producto
    if (product.imagePublicId) {
      try {
        await deleteImage(product.imagePublicId);
      } catch (deleteError) {
        logger.error(`[Product] Error eliminando imagen principal: ${deleteError.message}`);
      }
    }

    if (product.gallery?.length > 0) {
      for (const item of product.gallery) {
        try {
          await deleteImage(item.publicId);
        } catch (deleteError) {
          logger.error(`[Product] Error eliminando imagen de galería: ${deleteError.message}`);
        }
      }
    }

    await product.deleteOne();

    logger.info(`[Product] Eliminado: ${product.name}`);

    emitProductEvent(PRODUCT_EVENTS.DELETED, { id: product._id });

    return ok(res, null, "Producto eliminado correctamente");
  } catch (error) { throw error; }
};

/* =========================================================
   TOGGLE AVAILABILITY
========================================================= */
export const toggleProductAvailability = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) return badRequest(res, "ID inválido");

    const product = await Product.findById(req.params.id);
    if (!product) return notFound(res, "Producto no encontrado");

    product.available = !product.available;
    await product.save();

    emitProductEvent(PRODUCT_EVENTS.UPDATED, product);
    emitProductEvent(PRODUCT_EVENTS.AVAILABILITY_CHANGED, { id: product._id, available: product.available });

    return ok(res, product, `Producto ${product.available ? "activado" : "desactivado"}`);
  } catch (error) { throw error; }
};

/* =========================================================
   SYNC AVAILABILITY — verifica stock de ingredientes
========================================================= */
export const syncProductAvailability = async (req, res, next) => {
  try {
    const products = await Product.find({ hasRecipe: true });
    let updated = 0;

    for (const product of products) {
      const recipe = await Recipe.findOne({ product: product._id })
        .populate("ingredients.inventoryItem")
        .lean();

      if (!recipe) continue;

      const available = recipe.ingredients.every(
        (ing) => ing.inventoryItem && ing.inventoryItem.stock >= ing.quantity
      );

      if (product.available !== available) {
        product.available = available;
        await product.save();
        updated++;

        emitProductEvent(PRODUCT_EVENTS.AVAILABILITY_CHANGED, { id: product._id, available });
      }
    }

    return ok(res, { updated }, `${updated} productos sincronizados`);
  } catch (error) { throw error; }
};

/* =========================================================
   STATS
========================================================= */
export const getProductStats = async (req, res, next) => {
  try {
    const [total, available, unavailable, byType, byCategory] = await Promise.all([
      Product.countDocuments(),
      Product.countDocuments({ available: true }),
      Product.countDocuments({ available: false }),
      Product.aggregate([{ $group: { _id: "$type", count: { $sum: 1 } } }]),
      Product.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]),
    ]);

    return ok(res, { total, available, unavailable, byType, byCategory });
  } catch (error) { throw error; }
};

/* =========================================================
   PRODUCTS WITH RECIPES
========================================================= */
export const getProductsWithRecipes = async (req, res, next) => {
  try {
    const { category, available } = req.query;

    const filter = {};
    if (category) filter.category = category;
    if (available !== undefined) filter.available = available === "true";

    const products = await Product.find(filter)
      .populate({
        path: 'recipeId',
        populate: [
          { path: 'ingredients.inventoryItem' },
          { path: 'product' }
        ]
      })
      .sort({ name: 1 })
      .lean();

    return ok(res, products);
  } catch (error) { throw error; }
};

/* =========================================================
   GET BEVERAGE PRODUCTS (for Variants)
========================================================= */
export const getBeverageProducts = async (req, res, next) => {
  try {
    const { category } = req.query;

    const filter = { type: "drink" };
    if (category) filter.category = category;

    const products = await Product.find(filter).sort({ name: 1 }).lean();

    return ok(res, products);
  } catch (error) { throw error; }
};

/* =========================================================
   PRODUCTS WITH INVENTORY
========================================================= */
export const getProductsWithInventory = async (req, res, next) => {
  try {
    const { type, category, available } = req.query;
    const filter = {};
    if (type) filter.type = type;
    if (category) filter.category = category;
    if (available !== undefined) filter.available = available === "true";

    const products = await Product.find(filter).lean();
    const productIds = products.map(p => p._id);
    
    const recipes = await Recipe.find({ product: { $in: productIds } })
      .populate("ingredients.inventoryItem", "name unit stock cost")
      .lean();
    
    const recipeMap = Object.fromEntries(recipes.map(r => [r.product.toString(), r]));
    
    const productsWithInventory = products.map(p => ({
      ...p,
      recipe: recipeMap[p._id.toString()] || null,
      hasRecipe: !!recipeMap[p._id.toString()]
    }));

    return ok(res, productsWithInventory);
  } catch (error) { throw error; }
};

/* =========================================================
   GET CATEGORIES
   Devuelve todas las categorías únicas existentes en los productos,
   con count de productos y distribución por tipo.
   Usado por el desktop para el selector de categorías y por el
   cliente web para el CategoryScroller.
========================================================= */
export const getCategories = async (req, res, next) => {
  try {
    const { type, activeOnly } = req.query;

    const matchStage = {};
    if (type)                      matchStage.type     = type;
    if (activeOnly === 'true')     matchStage.isActiveForPOS = true;

    const categories = await Product.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id:       "$category",
          count:     { $sum: 1 },
          available: { $sum: { $cond: ["$available", 1, 0] } },
          byType:    { $push: "$type" },
          featured:  { $sum: { $cond: ["$featured", 1, 0] } },
          // Tomar una imagen de muestra de la categoría
          sampleImage: { $first: "$image" },
        },
      },
      { $match: { _id: { $ne: null, $ne: "" } } },
      { $sort: { count: -1, _id: 1 } },
    ]);

    // Calcular cuántos son drinks vs food por categoría
    const formatted = categories.map((cat) => {
      const drinks = cat.byType.filter((t) => t === "drink").length;
      const food   = cat.byType.filter((t) => t === "food").length;
      return {
        id:          cat._id,
        name:        cat._id,
        count:       cat.count,
        available:   cat.available,
        featured:    cat.featured,
        drinks,
        food,
        sampleImage: cat.sampleImage || null,
      };
    });

    return ok(res, formatted);
  } catch (error) { throw error; }
};

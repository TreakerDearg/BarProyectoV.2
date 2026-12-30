import mongoose from "mongoose";
import Recipe from "../models/Recipe.js";
import InventoryItem from "../models/InventoryItem.js";
import Product from "../models/Product.js";
import ActivityLog from "../models/ActivityLog.js";
import { logger } from "../config/logger.js";
import { deleteImage } from "../config/cloudinary.js";
import { extractUploadedFile } from "../middlewares/upload.js";
import { unwrapMultipartJsonBody } from "../middlewares/validate.js";
import {
  ok, created, badRequest, notFound, conflict,
} from "../utils/response.js";
import { emitRecipeEvent, RECIPE_EVENTS } from "../utils/socketEvents.js";
import { getIO } from "../socket/index.js";
import { toRecipeDashboardDTO, toRecipeAnalyticsDTO } from "../dto/recipe.dto.js";

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const populateRecipe = (q) =>
  q.populate("product", "name type price")
    .populate("ingredients.inventoryItem", "name unit stock minStock cost")
    .populate("specifications.glassware", "name type category")
    .populate("specifications.ice", "name type category")
    .populate("specifications.decorations", "name type category")
    .populate("technique", "name category time");

/* =========================================================
   GET ALL
========================================================= */
export const getRecipes = async (req, res, next) => {
  try {
    const { type, category, search, isActive, drinkStyle } = req.query;

    const filter = {};
    if (type) filter.type = type;
    if (category) filter.category = category;
    if (isActive !== undefined) filter.isActive = isActive === "true";
    if (drinkStyle) filter.drinkStyle = drinkStyle;
    if (search) filter.$or = [
      { method: { $regex: search, $options: "i" } },
      { category: { $regex: search, $options: "i" } },
    ];

    const recipes = await populateRecipe(Recipe.find(filter).sort({ createdAt: -1 })).lean();
    return ok(res, recipes);
  } catch (error) { throw error; }
};

/* =========================================================
   GET ONE
========================================================= */
export const getRecipe = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return badRequest(res, "ID inválido");

    const recipe = await populateRecipe(Recipe.findById(id)).lean();
    if (!recipe) return notFound(res, "Receta no encontrada");

    return ok(res, recipe);
  } catch (error) { throw error; }
};

/* =========================================================
   CREATE
========================================================= */
export const createRecipe = async (req, res, next) => {
  try {
    const body = unwrapMultipartJsonBody(req.body);
    const parseJsonField = (val, fallback) => {
      if (Array.isArray(val)) return val;
      if (typeof val === "string" && val.trim().startsWith("[")) {
        try {
          const parsed = JSON.parse(val);
          return Array.isArray(parsed) ? parsed : fallback;
        } catch {
          return fallback;
        }
      }
      return fallback;
    };

    const {
      product, type, method = "",
      category = "general", image = "", imagePublicId = "",
      isPrimary = true, variantName = "", parentId = null,
    } = body;
    const ingredients = parseJsonField(body.ingredients, []);
    const steps = parseJsonField(body.steps, []);
    const isPrimaryBool = typeof isPrimary === "string" ? isPrimary !== "false" : Boolean(isPrimary);

    if (!product || !type) {
      return badRequest(res, "product y type son obligatorios");
    }
    if (!ingredients.length) {
      return badRequest(res, "Debes agregar al menos un ingrediente");
    }

    let finalProductId = product;
    let productDoc = null;

    if (isValidId(product)) {
      productDoc = await Product.findById(product);
    }

    // Auto-crear producto si se solicita o si no se encontró por ID pero viene nombre
    if (!productDoc && (req.body.autoCreateProduct || req.body.productName || (typeof product === "object" && product?.name))) {
      const prodName = req.body.productName || (typeof product === "object" ? product.name : String(product));
      const prodPrice = Number(req.body.productPrice || (typeof product === "object" ? product.price : 0)) || 0;
      const prodCategory = (category || req.body.category || "general").trim();

      // Reutilizar producto si ya existe con este nombre
      let existingProd = await Product.findOne({ name: prodName.toLowerCase().trim() });
      if (existingProd) {
        productDoc = existingProd;
      } else {
        productDoc = await Product.create({
          name: prodName.trim(),
          price: prodPrice,
          category: prodCategory,
          type: type || "drink",
          hasRecipe: true,
          available: true,
        });
      }
      finalProductId = productDoc._id;
    }

    if (!productDoc) return badRequest(res, "Producto no encontrado ni especificado para auto-creación");
    if (productDoc.type !== type) {
      return badRequest(res, "El tipo de receta debe coincidir con el tipo del producto");
    }

    // Si es una variante, verificar que parentId existe y es válido
    if (parentId) {
      if (!isValidId(parentId)) {
        return badRequest(res, "parentId inválido");
      }
      const parentRecipe = await Recipe.findById(parentId);
      if (!parentRecipe) {
        return badRequest(res, "Receta padre no encontrada");
      }
      if (parentRecipe.product.toString() !== finalProductId.toString()) {
        return badRequest(res, "La variante debe pertenecer al mismo producto que la receta padre");
      }
    }

    // Si no es primaria y no tiene parentId, es una variante sin padre (no permitido)
    if (!isPrimaryBool && !parentId) {
      return badRequest(res, "Las variantes deben tener una receta padre (parentId)");
    }

    // Si es primaria, verificar que no exista otra receta primaria para este producto
    if (isPrimaryBool) {
      const exists = await Recipe.findOne({ product: finalProductId, isPrimary: true });
      if (exists) return conflict(res, "Ya existe una receta primaria para este producto");
    }

    /* Limpiar y validar ingredientes */
    const cleanIngredients = ingredients
      .filter((i) => i.inventoryItem && i.quantity > 0)
      .map((i) => ({
        inventoryItem: i.inventoryItem,
        quantity: Number(i.quantity),
        unit: i.unit || "ml",
        order: i.order || 0,
        baseUnitMultiplier: i.baseUnitMultiplier || 1,
      }));

    const inventoryItems = await InventoryItem.find({
      _id: { $in: cleanIngredients.map((i) => i.inventoryItem) },
    }).lean();

    if (inventoryItems.length !== cleanIngredients.length) {
      return badRequest(res, "Uno o más ingredientes no existen en el inventario");
    }

    /* Limpiar steps */
    const cleanSteps = steps.map((s, i) => ({
      stepNumber: s.stepNumber || i + 1,
      instruction: typeof s === "string" ? s : s.instruction || "",
      time: Number(s?.time ?? 30),
    }));

    // Procesar imagen si se proporciona (archivo multipart o URL directa)
    let imageUrl = image || "";
    let imagePublicIdFinal = imagePublicId || "";

    if (req.file) {
      const uploaded = extractUploadedFile(req.file);
      imageUrl = uploaded.url;
      imagePublicIdFinal = uploaded.publicId;
      logger.info(`[Recipe] Imagen subida a Cloudinary: ${imagePublicIdFinal}`);
    }

    const recipe = await Recipe.create({
      product: finalProductId, ingredients: cleanIngredients, type, method,
      steps: cleanSteps, category, image: imageUrl, imagePublicId: imagePublicIdFinal,
      isPrimary: isPrimaryBool, variantName, parentId,
    });

    if (!productDoc.hasRecipe) {
      productDoc.hasRecipe = true;
      await productDoc.save();
    }

    const populated = await populateRecipe(Recipe.findById(recipe._id)).lean();

    // Emit socket event for recipe creation
    try {
      const io = getIO();
      if (io) {
        io.emit("recipe:created", { recipeId: recipe._id, productId: recipe.product, isPrimary, parentId });
      }
    } catch (socketError) {
      logger.error("[Recipe] Error emitting recipe:created event:", socketError);
    }

    logger.info(`[Recipe] Creada para producto: ${product} (isPrimary: ${isPrimary}, parentId: ${parentId})`);

    emitRecipeEvent(RECIPE_EVENTS.CREATED, populated);

    // Log de actividad
    ActivityLog.logRecipeActivity({
      userId: req.user?.id,
      userName: req.user?.name,
      userRole: req.user?.role,
      activityType: isPrimary ? "recipe_created" : "recipe_variant_created",
      description: isPrimary
        ? `Creó la receta de "${productDoc.name}"`
        : `Creó variante "${variantName || productDoc.name}" para "${productDoc.name}"`,
      recipeId: recipe._id,
      metadata: { productId: product, type, category, isPrimary, parentId },
      sessionId: req.user?.sessionId,
    }).catch(() => { });

    return created(res, populated, isPrimary ? "Receta creada correctamente" : "Variante creada correctamente");
  } catch (error) {
    logger.error("[Recipe] Error creando receta:", error);
    throw error;
  }
};

/* =========================================================
   UPDATE
========================================================= */
export const updateRecipe = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return badRequest(res, "ID inválido");

    const body = unwrapMultipartJsonBody(req.body);
    const ALLOWED = ["ingredients", "type", "method", "steps", "category", "image", "imagePublicId", "isActive", "drinkStyle"];
    const updates = Object.fromEntries(
      Object.entries(body).filter(([k]) => ALLOWED.includes(k))
    );

    if (typeof updates.ingredients === "string" && updates.ingredients.trim().startsWith("[")) {
      try { updates.ingredients = JSON.parse(updates.ingredients); } catch { /* noop */ }
    }
    if (typeof updates.steps === "string" && updates.steps.trim().startsWith("[")) {
      try { updates.steps = JSON.parse(updates.steps); } catch { /* noop */ }
    }

    // Manejar actualización o limpieza de imagen (archivo multipart o URL directa)
    if (req.file) {
      const existingRecipe = await Recipe.findById(id).lean();
      if (existingRecipe?.imagePublicId) {
        await deleteImage(existingRecipe.imagePublicId).catch((err) =>
          logger.error(`[Recipe] Error eliminando imagen anterior: ${err.message}`)
        );
      }
      const uploaded = extractUploadedFile(req.file);
      updates.image = uploaded.url;
      updates.imagePublicId = uploaded.publicId;
      logger.info(`[Recipe] Nueva imagen subida a Cloudinary: ${uploaded.publicId}`);
    } else if (updates.image === "") {
      const existingRecipe = await Recipe.findById(id).lean();
      if (existingRecipe?.imagePublicId) {
        await deleteImage(existingRecipe.imagePublicId).catch((err) =>
          logger.error(`[Recipe] Error eliminando imagen anterior: ${err.message}`)
        );
      }
      updates.imagePublicId = "";
    } else if (updates.image && !updates.imagePublicId) {
      updates.imagePublicId = "";
    }

    const updated = await Recipe.findByIdAndUpdate(id, updates, {
      returnDocument: "after", runValidators: true,
    });

    if (!updated) return notFound(res, "Receta no encontrada");

    const populated = await populateRecipe(Recipe.findById(id)).lean();
    logger.info(`[Recipe] Actualizada: ${id}`);

    // Emit socket event for recipe update
    try {
      const io = getIO();
      if (io) {
        io.emit("recipe:updated", { recipeId: id, productId: updated.product });
      }
    } catch (socketError) {
      logger.error("[Recipe] Error emitting recipe:updated event:", socketError);
    }

    emitRecipeEvent(RECIPE_EVENTS.UPDATED, populated);

    // Log de actividad
    ActivityLog.logRecipeActivity({
      userId: req.user?.id,
      userName: req.user?.name,
      userRole: req.user?.role,
      activityType: "recipe_updated",
      description: `Modificó la receta del producto "${populated.product?.name || id}"`,
      recipeId: id,
      metadata: { fieldsUpdated: Object.keys(updates), productId: updated.product },
      sessionId: req.user?.sessionId,
    }).catch(() => { });

    return ok(res, populated, "Receta actualizada correctamente");
  } catch (error) {
    logger.error("[Recipe] Error actualizando receta:", error);
    throw error;
  }
};

/* =========================================================
   DELETE
========================================================= */
export const deleteRecipe = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return badRequest(res, "ID inválido");

    const recipe = await Recipe.findById(id);
    if (!recipe) return notFound(res, "Receta no encontrada");

    const productId = recipe.product?.toString();

    // Eliminar imagen de Cloudinary si existe
    if (recipe.imagePublicId) {
      try {
        await deleteImage(recipe.imagePublicId);
        logger.info(`[Recipe] Imagen eliminada: ${recipe.imagePublicId}`);
      } catch (deleteError) {
        logger.error(`[Recipe] Error eliminando imagen: ${deleteError.message}`);
        // Continuar aunque falle la eliminación de la imagen
      }
    }

    const deleted = await recipe.deleteOne();
    if (!deleted) return notFound(res, "Receta no encontrada");

    if (productId) {
      await Product.findByIdAndUpdate(productId, { hasRecipe: false });
    }

    // Emit socket event for recipe deletion
    try {
      const io = getIO();
      if (io) {
        io.emit("recipe:deleted", { recipeId: id, productId });
      }
    } catch (socketError) {
      logger.error("[Recipe] Error emitting recipe:deleted event:", socketError);
    }

    logger.info(`[Recipe] Eliminada: ${id}`);

    emitRecipeEvent(RECIPE_EVENTS.DELETED, { id, productId });

    // Log de actividad
    ActivityLog.logRecipeActivity({
      userId: req.user?.id,
      userName: req.user?.name,
      userRole: req.user?.role,
      activityType: "recipe_deleted",
      description: `Eliminó la receta #${id.slice(-6)}`,
      recipeId: null, // ya no existe
      metadata: { deletedRecipeId: id, productId },
      sessionId: req.user?.sessionId,
    }).catch(() => { });

    return ok(res, null, "Receta eliminada correctamente");
  } catch (error) { throw error; }
};

/* =========================================================
   PROTOCOL (vista bartender)
========================================================= */
export const getRecipeProtocol = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return badRequest(res, "ID inválido");

    const recipe = await populateRecipe(Recipe.findById(id)).lean();
    if (!recipe) return notFound(res, "Receta no encontrada");

    return ok(res, {
      product: recipe.product,
      type: recipe.type,
      ingredients: recipe.ingredients.map((i) => ({
        name: i.inventoryItem?.name,
        quantity: i.quantity,
        unit: i.unit,
      })),
      method: recipe.method || "Estándar",
      steps: recipe.steps.length
        ? recipe.steps
        : [
          { stepNumber: 1, instruction: "Preparar ingredientes" },
          { stepNumber: 2, instruction: "Mezclar según receta" },
        ],
    });
  } catch (error) { throw error; }
};

/* =========================================================
   CHECK AVAILABILITY
========================================================= */
export const checkRecipeAvailability = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return badRequest(res, "ID inválido");

    const recipe = await populateRecipe(Recipe.findById(id)).lean();
    if (!recipe) return notFound(res, "Receta no encontrada");

    const missing = recipe.ingredients
      .filter((i) => !i.inventoryItem || i.inventoryItem.stock < i.quantity)
      .map((i) => ({
        name: i.inventoryItem?.name || "Desconocido",
        required: i.quantity,
        available: i.inventoryItem?.stock || 0,
        unit: i.unit,
      }));

    return ok(res, {
      available: missing.length === 0,
      missing,
    });
  } catch (error) { throw error; }
};

/* =========================================================
   BY PRODUCT
========================================================= */
export const getRecipesByProduct = async (req, res, next) => {
  try {
    const { productId } = req.params;
    if (!isValidId(productId)) return badRequest(res, "ID inválido");

    const recipes = await populateRecipe(
      Recipe.find({ product: productId }).sort({ createdAt: -1 })
    ).lean();

    return ok(res, recipes);
  } catch (error) { throw error; }
};

/* =========================================================
   RECIPES WITH VARIANTS
========================================================= */
export const getRecipesWithVariants = async (req, res, next) => {
  try {
    const { productId } = req.params;
    if (!isValidId(productId)) return badRequest(res, "ID inválido");

    const recipes = await populateRecipe(
      Recipe.find({ product: productId }).sort({ isPrimary: -1, createdAt: -1 })
    ).lean();

    // Group by primary and variants
    const primary = recipes.find(r => r.isPrimary);
    const variants = recipes.filter(r => !r.isPrimary);

    return ok(res, {
      primary,
      variants,
      all: recipes
    });
  } catch (error) { throw error; }
};

/* =========================================================
   DRINK PRODUCTS WITH RECIPES AND VARIANTS
========================================================= */
export const getDrinkProductsWithRecipes = async (req, res, next) => {
  try {
    const { category, available } = req.query;

    const productFilter = { type: "drink" };
    if (category) productFilter.category = category;
    if (available !== undefined) productFilter.available = available === "true";

    const products = await Product.find(productFilter).sort({ name: 1 }).lean();

    const productIds = products.map(p => p._id);

    // Get all recipes for these products (primary and variants)
    const recipes = await populateRecipe(
      Recipe.find({ product: { $in: productIds } }).sort({ isPrimary: -1, createdAt: -1 })
    ).lean();

    // Group recipes by product
    const recipeMap = new Map();
    recipes.forEach(recipe => {
      const productId = recipe.product.toString();
      if (!recipeMap.has(productId)) {
        recipeMap.set(productId, {
          primary: null,
          variants: [],
          all: []
        });
      }
      const productRecipes = recipeMap.get(productId);
      if (recipe.isPrimary) {
        productRecipes.primary = recipe;
      } else {
        productRecipes.variants.push(recipe);
      }
      productRecipes.all.push(recipe);
    });

    // Combine products with their recipes
    const productsWithRecipes = products.map(product => {
      const productRecipes = recipeMap.get(product._id.toString()) || {
        primary: null,
        variants: [],
        all: []
      };

      return {
        ...product,
        hasRecipe: !!productRecipes.primary,
        primaryRecipe: productRecipes.primary,
        variants: productRecipes.variants,
        allRecipes: productRecipes.all,
        totalVariants: productRecipes.variants.length
      };
    });

    // Filter to only include products that have at least a primary recipe
    // This endpoint's responsibility: products WITH recipes, not all products
    const productsWithPrimaryRecipes = productsWithRecipes.filter(p => p.hasRecipe);

    return ok(res, productsWithPrimaryRecipes);
  } catch (error) { throw error; }
};

/* =========================================================
   DASHBOARD STATS
========================================================= */
export const getDashboardStats = async (req, res, next) => {
  try {
    const { type, category } = req.query;

    const filter = {};
    if (type) filter.type = type;
    if (category) filter.category = category;

    // Get all recipes
    const recipes = await Recipe.find(filter)
      .populate("product", "name price type")
      .lean();

    // Get all beverage products
    const beverageProducts = await Product.find({ type: "drink" }).lean();
    const beverageProductIds = beverageProducts.map(p => p._id);

    // Calculate metrics
    const totalRecipes = recipes.length;
    const primaryRecipes = recipes.filter(r => r.isPrimary === true).length;
    const variantRecipes = recipes.filter(r => r.isPrimary === false).length;
    const drinkRecipes = recipes.filter(r => r.type === "drink").length;
    const foodRecipes = recipes.filter(r => r.type === "food").length;

    // Beverage metrics
    const totalBeverages = beverageProducts.length;
    const beveragesWithRecipe = beverageProducts.filter(p => p.recipeId).length;
    const beveragesWithoutRecipe = totalBeverages - beveragesWithRecipe;

    // Calculate coverage percentage
    const coveragePercentage = totalBeverages > 0
      ? Number((beveragesWithRecipe / totalBeverages * 100).toFixed(1))
      : 0;

    // Calculate average cost and margin
    const recipesWithCost = recipes.filter(r => r.totalCost && r.totalCost > 0);
    const avgCost = recipesWithCost.length > 0
      ? Number((recipesWithCost.reduce((sum, r) => sum + r.totalCost, 0) / recipesWithCost.length).toFixed(2))
      : 0;

    const recipesWithMargin = recipes.filter(r => r.product?.price && r.totalCost);
    const avgMargin = recipesWithMargin.length > 0
      ? Number((recipesWithMargin.reduce((sum, r) => sum + calculateMargin(r.product.price, r.totalCost), 0) / recipesWithMargin.length).toFixed(2))
      : 0;

    // Category counts
    const categoryCounts = recipes.reduce((acc, r) => {
      acc[r.category] = (acc[r.category] || 0) + 1;
      return acc;
    }, {});

    const dashboardData = {
      stats: {
        totalRecipes,
        primaryRecipes,
        variantRecipes,
        drinkRecipes,
        foodRecipes,
        avgCost,
        avgMargin,
        categoryCounts,
        totalBeverages,
        beveragesWithRecipe,
        beveragesWithoutRecipe,
        coveragePercentage
      }
    };

    return ok(res, dashboardData);
  } catch (error) { throw error; }
};

/* =========================================================
   DASHBOARD RECENT RECIPES
========================================================= */
export const getDashboardRecent = async (req, res, next) => {
  try {
    const { limit = 10 } = req.query;

    const recentRecipes = await Recipe.find()
      .populate("product", "name price category type image")
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .lean();

    const enrichedRecipes = recentRecipes.map(r => ({
      _id: r._id,
      name: r.product?.name || "Sin nombre",
      image: r.image || r.product?.image || "",
      category: r.category,
      type: r.type,
      price: r.product?.price || 0,
      totalCost: r.totalCost,
      margin: calculateMargin(r.product?.price, r.totalCost),
      createdAt: r.createdAt,
    }));

    return ok(res, enrichedRecipes);
  } catch (error) { throw error; }
};

/* =========================================================
   DASHBOARD WARNINGS
========================================================= */
export const getDashboardWarnings = async (req, res, next) => {
  try {
    const recipes = await Recipe.find()
      .populate("product", "name price")
      .populate("ingredients.inventoryItem", "name stock minStock")
      .lean();

    const warnings = [];

    // Recetas sin imagen
    const recipesWithoutImage = recipes.filter(r => !r.image && !r.product?.image);
    if (recipesWithoutImage.length > 0) {
      warnings.push({
        id: 'no-image',
        type: 'no-image',
        title: 'Recetas sin imagen',
        description: `${recipesWithoutImage.length} recetas sin fotografía`,
        severity: 'medium',
        count: recipesWithoutImage.length,
        items: recipesWithoutImage.slice(0, 5).map(r => ({
          _id: r._id,
          name: r.product?.name || "Sin nombre",
        })),
      });
    }

    // Recetas con bajo margen
    const lowMarginRecipes = recipes.filter(r => calculateMargin(r.product?.price, r.totalCost) < 30);
    if (lowMarginRecipes.length > 0) {
      warnings.push({
        id: 'low-margin',
        type: 'low-margin',
        title: 'Margen bajo',
        description: `${lowMarginRecipes.length} recetas con margen < 30%`,
        severity: 'medium',
        count: lowMarginRecipes.length,
        items: lowMarginRecipes.slice(0, 5).map(r => ({
          _id: r._id,
          name: r.product?.name || "Sin nombre",
          margin: calculateMargin(r.product?.price, r.totalCost),
        })),
      });
    }

    // Ingredientes con stock crítico
    const lowStockIngredients = [];
    recipes.forEach(r => {
      r.ingredients.forEach(ing => {
        if (ing.inventoryItem && ing.inventoryItem.stock <= ing.inventoryItem.minStock) {
          lowStockIngredients.push({
            recipeId: r._id,
            recipeName: r.product?.name || "Sin nombre",
            ingredientName: ing.inventoryItem.name,
            required: ing.quantity,
            available: ing.inventoryItem.stock,
            unit: ing.unit,
          });
        }
      });
    });

    if (lowStockIngredients.length > 0) {
      warnings.push({
        id: 'low-stock',
        type: 'low-stock',
        title: 'Stock bajo',
        description: `${lowStockIngredients.length} ingredientes con stock crítico`,
        severity: 'high',
        count: lowStockIngredients.length,
        items: lowStockIngredients.slice(0, 5),
      });
    }

    return ok(res, warnings);
  } catch (error) { throw error; }
};

/* =========================================================
   DASHBOARD SUGGESTIONS
========================================================= */
export const getDashboardSuggestions = async (req, res, next) => {
  try {
    const suggestions = [];

    // Recetas populares sin variantes
    const recipesWithoutVariants = await Recipe.find({ isPrimary: true })
      .populate("product", "name price")
      .lean();

    for (const recipe of recipesWithoutVariants) {
      const variantCount = await Recipe.countDocuments({ parentId: recipe._id });
      if (variantCount === 0 && recipe.product?.price > 10) {
        suggestions.push({
          id: 'create-variant',
          type: 'create-variant',
          title: 'Crear variante',
          description: `${recipe.product?.name} tiene potencial para variante sin alcohol`,
          recipeId: recipe._id,
          recipeName: recipe.product?.name,
        });
      }
    }

    // Recetas sin decoración
    const recipesWithoutDecoration = await Recipe.find({
      $or: [
        { decorationIds: { $exists: false } },
        { decorationIds: { $size: 0 } }
      ]
    }).populate("product", "name").lean();

    recipesWithoutDecoration.slice(0, 3).forEach(r => {
      suggestions.push({
        id: 'add-decoration',
        type: 'add-decoration',
        title: 'Agregar decoración',
        description: `${r.product?.name} podría usar decoración para mejorar presentación`,
        recipeId: r._id,
        recipeName: r.product?.name,
      });
    });

    return ok(res, suggestions);
  } catch (error) { throw error; }
};

/* =========================================================
   RECIPE ANALYTICS
========================================================= */
export const getRecipeAnalytics = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return badRequest(res, "ID inválido");

    const analyticsData = await toRecipeAnalyticsDTO(id);
    if (!analyticsData) return notFound(res, "Receta no encontrada");

    return ok(res, analyticsData);
  } catch (error) { throw error; }
};

/* =========================================================
   RECIPE TIMELINE
========================================================= */
export const getRecipeTimeline = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return badRequest(res, "ID inválido");

    const recipe = await Recipe.findById(id).lean();
    if (!recipe) return notFound(res, "Receta no encontrada");

    // Generar timeline basado en timestamps y cambios
    const timeline = [
      {
        _id: `${recipe._id}-created`,
        version: '1.0',
        type: 'created',
        date: recipe.createdAt,
        author: 'System',
        description: 'Receta creada',
        changes: [],
      },
    ];

    if (recipe.updatedAt && recipe.updatedAt.getTime() !== recipe.createdAt.getTime()) {
      timeline.push({
        _id: `${recipe._id}-updated`,
        version: '1.1',
        type: 'updated',
        date: recipe.updatedAt,
        author: 'System',
        description: 'Receta actualizada',
        changes: ['Ingredientes modificados', 'Pasos actualizados'],
      });
    }

    // Agregar eventos de variantes
    if (recipe.parentId) {
      timeline.push({
        _id: `${recipe._id}-variant`,
        version: '2.0',
        type: 'variant_created',
        date: recipe.createdAt,
        author: 'System',
        description: `Variante creada desde receta padre`,
        changes: [`Variante: ${recipe.variantName || 'Sin nombre'}`],
      });
    }

    return ok(res, timeline.sort((a, b) => new Date(b.date) - new Date(a.date)));
  } catch (error) { throw error; }
};

/* =========================================================
   CREATE VARIANT FROM RECIPE (BARRA & COCINA)
========================================================= */
export const createRecipeVariant = async (req, res, next) => {
  try {
    const { id: parentRecipeId } = req.params;
    const {
      productId,
      variantName,
      variantType = "size",
      multiplier = 1,
      ingredientReplacements = [],
      excludedIngredientIds = [],
      additionalIngredients = [],
      newPrice,
      additionalCost = 0,
    } = req.body;

    // Validate IDs
    if (!isValidId(parentRecipeId)) return badRequest(res, "ID de receta padre inválido");

    // Validate parent recipe exists
    const parentRecipe = await Recipe.findById(parentRecipeId).lean();
    if (!parentRecipe) return notFound(res, "Receta padre no encontrada");

    // Target product can be the passed productId OR inherited from parent recipe
    const targetProductId = productId && isValidId(productId) ? productId : parentRecipe.product;
    const product = await Product.findById(targetProductId).lean();
    if (!product) return notFound(res, "Producto no encontrado");

    // Check for duplicate variant name under same parent recipe
    const existingVariant = await Recipe.findOne({
      parentId: parentRecipeId,
      variantName: variantName || "",
    }).lean();

    if (existingVariant) {
      return badRequest(res, "Ya existe una variante con este nombre para esta ficha técnica");
    }

    // Excluded IDs list (for mocktails/allergens)
    const excludedIds = Array.isArray(excludedIngredientIds)
      ? excludedIngredientIds.map((id) => id?.toString())
      : [];

    // Build ingredients with multiplier or replacements
    const effectiveMultiplier = Number(multiplier) > 0 ? Number(multiplier) : 1;
    let ingredients = (parentRecipe.ingredients || [])
      .filter((ing) => {
        const id = (ing.inventoryItem?._id || ing.inventoryItem)?.toString();
        return !excludedIds.includes(id);
      })
      .map((ing) => {
        let invItem = ing.inventoryItem?._id || ing.inventoryItem;
        let qty = Math.round(Number(ing.quantity) * effectiveMultiplier * 100) / 100;
        let unit = ing.unit;

        // Check for item replacement
        const replacement = Array.isArray(ingredientReplacements)
          ? ingredientReplacements.find(
            (r) => r.originalItemId?.toString() === invItem?.toString()
          )
          : null;

        if (replacement && replacement.newItemId) {
          invItem = replacement.newItemId;
          if (replacement.newQuantity) qty = Number(replacement.newQuantity);
          if (replacement.newUnit) unit = replacement.newUnit;
        }

        return {
          inventoryItem: invItem,
          quantity: qty,
          unit: unit,
          order: ing.order || 0,
          baseUnitMultiplier: ing.baseUnitMultiplier || 1,
        };
      });

    // Append additional ingredients (e.g. syrups, non-alcoholic base)
    if (Array.isArray(additionalIngredients)) {
      additionalIngredients.forEach((add, idx) => {
        if (add.inventoryItem && add.quantity > 0) {
          ingredients.push({
            inventoryItem: add.inventoryItem,
            quantity: Number(add.quantity),
            unit: add.unit || "ml",
            order: ingredients.length + idx + 1,
            baseUnitMultiplier: add.baseUnitMultiplier || 1,
          });
        }
      });
    }

    // Copy steps from parent recipe
    const steps = (parentRecipe.steps || []).map((step) => ({
      stepNumber: step.stepNumber,
      instruction: step.instruction,
      technique: step.technique,
      time: step.time,
      temperature: step.temperature,
    }));

    // Calculate approximate or provided total cost
    const baseCost = parentRecipe.totalCost || 0;
    const computedCost =
      Math.round((baseCost * effectiveMultiplier + Number(additionalCost || 0)) * 100) / 100;

    // Create variant recipe (Works for BOTH drink and food)
    const variantRecipe = new Recipe({
      product: targetProductId,
      parentId: parentRecipeId,
      isPrimary: false,
      variantName: variantName || `${product.name} - Variante`,
      variantType: variantType || "size",
      newPrice: Number(newPrice) || 0,
      type: parentRecipe.type,
      category: parentRecipe.category,
      drinkStyle: parentRecipe.drinkStyle,
      ingredients,
      steps,
      method: parentRecipe.method,
      technique: parentRecipe.technique,
      image: parentRecipe.image,
      imagePublicId: parentRecipe.imagePublicId,
      specifications: parentRecipe.specifications,
      totalCost: computedCost,
      isActive: true,
    });

    await variantRecipe.save();

    // Update product's recipeId if it doesn't have one
    if (!product.recipeId) {
      await Product.findByIdAndUpdate(targetProductId, { recipeId: variantRecipe._id });
    }

    // Populate and return
    const populatedVariant = await populateRecipe(
      Recipe.findById(variantRecipe._id)
    ).lean();

    // Log de actividad
    ActivityLog.logRecipeActivity({
      userId: req.user?.id,
      userName: req.user?.name,
      userRole: req.user?.role,
      activityType: "recipe_variant_created",
      description: `Creó variante "${variantName || product.name}" (${parentRecipe.type === "drink" ? "Barra" : "Cocina"
        })`,
      recipeId: variantRecipe._id,
      metadata: { parentRecipeId, productId: targetProductId, variantName, variantType },
      sessionId: req.user?.sessionId,
    }).catch(() => { });

    return ok(res, populatedVariant, "Variante creada exitosamente");
  } catch (error) {
    throw error;
  }
};

/* =========================================================
   HELPER FUNCTIONS
========================================================= */
function calculateMargin(price, cost) {
  if (!price || price === 0) return 0;
  return Number(((price - cost) / price * 100).toFixed(2));
}

/* =========================================================
   RECIPE LOGS — historial de actividad de recetas
   GET /recipes/dashboard/logs?limit=50&recipeId=xxx
========================================================= */
export const getRecipeLogs = async (req, res, next) => {
  try {
    const { limit = 50, recipeId, page = 1 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const filter = {
      activityType: {
        $in: [
          "recipe_created",
          "recipe_updated",
          "recipe_deleted",
          "recipe_variant_created",
          "recipe_accessed",
        ],
      },
    };

    if (recipeId && isValidId(recipeId)) {
      filter.recipeId = recipeId;
    }

    const [logs, total] = await Promise.all([
      mongoose.model("ActivityLog")
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .populate("userId", "name email role avatar")
        .lean(),
      mongoose.model("ActivityLog").countDocuments(filter),
    ]);

    // Enriquecer con nombre del usuario si no vino del populate
    const enriched = logs.map((l) => ({
      _id: l._id,
      activityType: l.activityType,
      description: l.description,
      userName: l.userId?.name || l.userName,
      userRole: l.userId?.role || l.userRole,
      userAvatar: l.userId?.avatar || null,
      recipeId: l.recipeId,
      metadata: l.metadata,
      createdAt: l.createdAt,
    }));

    return ok(res, { data: enriched, total, page: Number(page), limit: Number(limit) });
  } catch (error) { throw error; }
};

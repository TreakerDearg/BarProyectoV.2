import mongoose from "mongoose";
import { addPoints } from "../utils/points.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Menu from "../models/Menu.js";
import Table from "../models/Table.js";
import Discount from "../models/Discount.js";
import ActivityLog from "../models/ActivityLog.js";
import { io } from "../server.js";
import { logger } from "../config/logger.js";
import {
  ok, created, badRequest, notFound, serverError, forbidden, unauthorized,
} from "../utils/response.js";
import { calculateProductsPricingMap, calculateProductPrice } from "../utils/pricingEngine.js";
import { toOrderDTO, toOrderListDTO } from "../mappers/order.mapper.js";
import { attachTableSummary } from "../services/tableSummary.service.js";
import PricingEvent from "../models/PricingEvent.js";

const emitTableSummarySync = async (tableId) => {
  const id = getTableId(tableId);
  if (!id) return;
  try {
    const rawTable = await Table.findById(id).lean();
    if (!rawTable) return;
    const decorated = await attachTableSummary(rawTable);
    io.emit("table:update", decorated);
    io.to(`table:${id}`).emit("table:update", decorated);
  } catch (err) {
    logger.warn("[Order] No se pudo emitir table:update enriquecido:", err?.message);
  }
};

/* =========================================================
   CONSTANTS
========================================================= */
const ORDER_STATUS = ["pending", "in-progress", "completed", "cancelled"];
const ITEM_STATUS = ["pending", "preparing", "ready", "served", "cancelled"];

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const DISCOUNT_REASONS = ["WAIT_TIME", "QUALITY_ISSUE", "COMP", "EMPLOYEE", "OTHER"];

const validateActiveTableSession = async (tableId, sessionId, dbSession) => {
  const tableDoc = await Table.findById(tableId).session(dbSession);
  if (!tableDoc) return { error: "Mesa no encontrada", code: "notFound" };
  if (!tableDoc.canAcceptOrders()) return { error: "La mesa no está activa", code: "badRequest" };
  if (!tableDoc.isValidSession(sessionId)) return { error: "Sesión de mesa inválida", code: "badRequest" };
  return { tableDoc };
};

/* =========================================================
   SOCKET HELPERS — Emisión centralizada
   Emite a: tabla, orders:global, roles relevantes
   Y también al usuario cliente si la orden tiene userId.
========================================================= */
const getTableId = (table) => table?._id?.toString?.() || table?.toString?.() || "";

const populateOrderDoc = async (order) => {
  if (!order || typeof order.populate !== "function") return order;
  await order.populate([
    { path: "table", select: "number status location capacity" },
    { path: "items.product", select: "name type price" },
  ]);
  return order;
};

const emitOrderUpdate = (order) => {
  const dto = toOrderDTO(order);
  const tableId = getTableId(order.table);
  // Emisión directa a la sala de la mesa (room table:{id})
  if (tableId) {
    io.to(`table:${tableId}`).emit("order:update", dto);
    io.to(`table:${tableId}`).emit("order:updated", dto);
    // Broadcast legacy con nombre de evento compuesto
    io.emit(`table:${tableId}`, { event: "order:update", order: dto });
    io.emit(`table:${tableId}`, { event: "order:updated", order: dto });
  }
  // Emisión global a órdenes
  io.to("orders:global").emit("order:update", dto);
  io.to("orders:global").emit("order:updated", dto);
  // Emitir al cliente propietario del pedido (tiempo real para el cliente web/móvil)
  if (order.userId) {
    io.to(`user:${order.userId}`).emit("order:update", dto);
    io.to(`user:${order.userId}`).emit("order:updated", dto);
  }
};

const emitOrderCreate = (order) => {
  const dto = toOrderDTO(order);
  const tableId = getTableId(order.table);
  // Emisión directa a la sala de la mesa (room table:{id})
  if (tableId) {
    io.to(`table:${tableId}`).emit("order:created", dto);
    // Broadcast legacy con nombre de evento compuesto
    io.emit(`table:${tableId}`, { event: "order:created", order: dto });
  }
  // Global y roles
  io.to("orders:global").emit("order:created", dto);
  io.to("role:kitchen").emit("order:new", dto);
  io.to("role:bartender").emit("order:new", dto);
  // Emitir al cliente propietario del pedido
  if (order.userId) {
    io.to(`user:${order.userId}`).emit("order:created", dto);
  }
};

const emitOrderDelete = (order) => {
  const tableId = getTableId(order.table);
  if (tableId) {
    io.to(`table:${tableId}`).emit("order:deleted", order);
    io.emit(`table:${tableId}`, { event: "order:deleted", order });
  }
  io.to("orders:global").emit("order:deleted", order);
};

/* =========================================================
   MENU EXPANSION HELPER
========================================================= */
const expandMenuItems = async (menuId, session) => {
  const menu = await Menu.findById(menuId).session(session);
  if (!menu) throw new Error("Menú no encontrado");

  // Extraer todos los productos de todas las categorías
  const productIds = menu.categories.flatMap(cat =>
    cat.products.map(p => p.product)
  );

  const products = await Product.find({
    _id: { $in: productIds },
    available: true,
    isActiveForPOS: true,
  }).session(session);

  return products;
};

/* =========================================================
   GET ALL ORDERS
========================================================= */
export const getOrders = async (req, res, next) => {
  try {
    const { status, table, sessionId, sessionStatus, limit = 100 } = req.query;

    const filter = {};
    if (status) filter.status = status;
    if (sessionId) filter.sessionId = sessionId;
    if (table) filter.table = table;
    if (sessionStatus) filter.sessionStatus = sessionStatus;

    const orders = await Order.find(filter)
      .populate("table", "number status location capacity")
      .populate("items.product", "name type price")
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .lean();

    return ok(res, toOrderListDTO(orders));
  } catch (error) {
    throw error;
  }
};

/* =========================================================
   GET ONE ORDER
========================================================= */
export const getOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return badRequest(res, "ID inválido");

    const order = await Order.findById(id)
      .populate("table", "number status location capacity")
      .populate("items.product", "name type price")
      .populate("createdBy", "name role")
      .lean();

    if (!order) return notFound(res, "Orden no encontrada");

    return ok(res, toOrderDTO(order));
  } catch (error) {
    throw error;
  }
};

/* =========================================================
   CREATE ORDER
========================================================= */
export const createOrder = async (req, res, next) => {
  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const { items, table, sessionId, notes = "", priority = "normal" } = req.body;

    /* ─── Validaciones básicas ─── */
    if (!items?.length) {
      if (session.inTransaction()) await session.abortTransaction();
      return badRequest(res, "Debes agregar al menos un producto o menú");
    }

    let resolvedTable = table;
    let resolvedSessionId = sessionId;

    /* ─── Soporte Retiro en Barra (sin mesa asignada) ─── */
    if (!resolvedTable) {
      const barTable = await Table.findOne({ location: "bar" }).session(session)
        || await Table.findOne().session(session);
      if (!barTable) {
        if (session.inTransaction()) await session.abortTransaction();
        return badRequest(res, "No hay mesas ni barra configuradas en el sistema");
      }
      resolvedTable = barTable._id;
      resolvedSessionId = resolvedSessionId || `bar-${Date.now()}`;
    } else {
      if (!resolvedSessionId) {
        if (session.inTransaction()) await session.abortTransaction();
        return badRequest(res, "El sessionId es requerido");
      }
      /* ─── Validar mesa ─── */
      const tableValidation = await validateActiveTableSession(resolvedTable, resolvedSessionId, session);
      if (tableValidation.error) {
        if (session.inTransaction()) await session.abortTransaction();
        if (tableValidation.code === "notFound") return notFound(res, tableValidation.error);
        return badRequest(res, tableValidation.error);
      }
    }

    /* ─── Separar productos y menús ─── */
    const productItems = items.filter(i => i.product && !i.menu);
    const menuItems = items.filter(i => i.menu);

    /* ─── Obtener productos ─── */
    const productIds = productItems.map((i) => i.product);
    const products = await Product.find({
      _id: { $in: productIds },
      available: true,
      isActiveForPOS: true,
    }).session(session);

    const productMap = Object.fromEntries(products.map((p) => [p._id.toString(), p]));
    const requestedAudience =
      req.body?.audience === "app" || req.body?.audience === "web"
        ? req.body.audience
        : req.headers?.["x-client-platform"] === "mobile"
          ? "app"
          : req.user?.role === "client"
            ? "web"
            : null;
    const { pricingMap } = await calculateProductsPricingMap(products, {
      audience: requestedAudience,
    });

    const roundMoney = (val) => Math.round((Number(val) || 0) * 100) / 100;
    const promoSavingsMap = new Map();

    /* ─── Construir items de productos con precios dinámicos, promos y variantes ─── */
    const orderItems = productItems.map((item) => {
      const product = productMap[item.product?.toString()];
      if (!product) throw new Error("Producto inválido");

      const qty = Math.max(1, Number(item.quantity) || 1);
      const pricing = pricingMap.get(product._id.toString());
      const hasVariantOverride = Boolean(
        item.variantId && item.price !== undefined && item.price !== null && Number(item.price) >= 0
      );

      let unitPrice = pricing?.multiplierPrice ?? Number(product.price || 0);
      if (item.isReward) {
        unitPrice = 0;
      } else if (hasVariantOverride) {
        unitPrice = Number(item.price);
      } else if (pricing?.activePromotion && !item.isReward) {
        const promo = pricing.activePromotion;
        let promoDiscountAmount = 0;
        if (promo.type === "PERCENT" || promo.type === "FLAT") {
          promoDiscountAmount = roundMoney(Math.max(0, (pricing.multiplierPrice - pricing.finalPrice) * qty));
        } else if (promo.type === "2X1" && qty >= 2) {
          const freeUnits = Math.floor(qty / 2);
          promoDiscountAmount = roundMoney(freeUnits * pricing.multiplierPrice);
        }

        if (promoDiscountAmount > 0) {
          const prev = promoSavingsMap.get(promo.id) || {
            type: promo.type === "2X1" ? "PERCENT" : promo.type,
            value: promo.type === "2X1" ? 50 : promo.value,
            amount: 0,
            reason: "OTHER",
            promotionId: promo.id,
            promotionName: promo.name,
            note: `Promoción automática: ${promo.name}`,
            items: [],
            appliedAt: new Date(),
          };
          prev.amount = roundMoney(prev.amount + promoDiscountAmount);
          prev.items.push(product._id.toString());
          promoSavingsMap.set(promo.id, prev);
        }
      }

      const displayName = item.variantName
        ? `${product.name} (${item.variantName})`
        : product.name;

      return {
        product: product._id,
        name: displayName,
        quantity: qty,
        price: unitPrice,
        type: product.type === "food" ? "food" : "drink",
        status: "pending",
        notes: item.notes || "",
        variantId: item.variantId || null,
        variantName: item.variantName || "",
        recipeId: item.recipeId || null,
        isReward: Boolean(item.isReward),
      };
    });

    /* ─── Procesar menús y expandir sus productos ─── */
    for (const menuItem of menuItems) {
      const menuProducts = await expandMenuItems(menuItem.menu, session);
      const menu = await Menu.findById(menuItem.menu).session(session);
      const { pricingMap: menuPricingMap } = await calculateProductsPricingMap(menuProducts, {
        audience: requestedAudience,
      });

      // Agregar el menú como un item tipo "menu"
      orderItems.push({
        menu: menuItem.menu,
        name: menu.name,
        quantity: Math.max(1, Number(menuItem.quantity) || 1),
        price: menuItem.price || 0, // Precio del menú completo
        type: "menu",
        status: "pending",
        notes: menuItem.notes || "",
        menuItems: menuProducts.map(p => p._id), // IDs de productos del menú
      });

      // Agregar productos individuales del menú como items separados
      for (const product of menuProducts) {
        const pBreakdown = menuPricingMap.get(product._id.toString());
        const dynamicPrice = pBreakdown?.finalPrice ?? product.price;
        orderItems.push({
          product: product._id,
          name: product.name,
          quantity: Math.max(1, Number(menuItem.quantity) || 1),
          price: dynamicPrice,
          type: product.type === "food" ? "food" : "drink",
          status: "pending",
          notes: `Parte de menú: ${menu.name}`,
        });
      }
    }

    const autoDiscounts = Array.from(promoSavingsMap.values());
    const autoDiscountTotal = roundMoney(
      autoDiscounts.reduce((sum, entry) => sum + Number(entry.amount || 0), 0)
    );

    /* ─── Crear orden ─── */
    const [order] = await Order.create(
      [{
        items: orderItems,
        table: resolvedTable,
        sessionId: resolvedSessionId,
        notes,
        priority,
        sessionStatus: "open",
        status: "pending",
        discountTotal: autoDiscountTotal,
        discounts: autoDiscounts,
        createdBy: req.user?.id || null,
        // Si el usuario autenticado es cliente (role=client), guardarlo como userId
        // para poder filtrar su historial posteriormente.
        userId: (req.user?.role === "client") ? (req.user.id || null) : null,
      }],
      { session }
    );

    if (req.user?.id) {
      const userLog = await mongoose.model("User").findById(req.user.id).select("name role").lean();
      await ActivityLog.create([{
        userId: req.user.id,
        userName: userLog?.name || "Sistema",
        userRole: userLog?.role || "waiter",
        activityType: "order_created",
        description: `Creó orden ${order._id} en mesa ${resolvedTable}`,
        metadata: { itemsCount: orderItems.length, priority },
        sessionId: resolvedSessionId,
        orderId: order._id,
        tableId: resolvedTable,
      }], { session });
    }

    // Actualizar la mesa ANTES del commit para mantener la transacción válida
    const updatedTable = await Table.findById(resolvedTable).session(session);
    if (updatedTable) {
      await updatedTable.save({ session });
    }

    await session.commitTransaction();

    if (updatedTable) {
      io.emit("table:update", updatedTable);
      io.to(`table:${resolvedTable}`).emit("table:update", updatedTable);
    }

    // Award points for placing an order (fire-and-forget, non-blocking)
    if (order.userId || req.user?.id) {
      const uid = order.userId || req.user.id;
      const qty = order.items?.length ?? 1;
      addPoints(uid, qty * 5, `Pedido #${order._id}`, order._id, 'Order')
        .catch(err => console.warn('[points] order addPoints failed:', err.message));
    }

    await populateOrderDoc(order);

    logger.info(`[Order] Nueva orden creada: ${order._id} → mesa ${resolvedTable}`);
    emitOrderCreate(order);

    return created(res, toOrderDTO(order), "Orden creada correctamente");

  } catch (error) {
    try {
      if (session.inTransaction()) await session.abortTransaction();
    } catch { }
    if (error?.message === "Producto inválido" || error?.message === "Menú no encontrado") {
      return badRequest(res, error.message);
    }
    throw error;
  } finally {
    session.endSession();
  }
};

/* =========================================================
   UPDATE ORDER STATUS
========================================================= */
export const updateOrderStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!id) return badRequest(res, "ID de orden es requerido");
    if (!isValidId(id)) return badRequest(res, "ID de orden inválido");
    if (!status) return badRequest(res, "Estado es requerido");

    if (!ORDER_STATUS.includes(status)) {
      return badRequest(res, `Estado inválido. Válidos: ${ORDER_STATUS.join(", ")}`);
    }

    const order = await Order.findById(id);
    if (!order) return notFound(res, "Orden no encontrada");
    if (order.sessionStatus === "closed") return badRequest(res, "La orden ya está cerrada");

    order.status = status;

    if (status === "cancelled") {
      order.closedAt = new Date();
    }

    await order.save();

    // Actualizar la mesa para reflejar el cambio en la orden
    const updatedTable = await Table.findById(order.table);
    if (updatedTable) {
      io.emit("table:update", updatedTable);
      io.to(`table:${order.table}`).emit("table:update", updatedTable);
    }

    await populateOrderDoc(order);
    emitOrderUpdate(order);

    logger.info(`[Order] ${order._id} → status: ${status}`);

    return ok(res, toOrderDTO(order), `Orden ${status} correctamente`);
  } catch (error) {
    logger.error("[Order] Error updating order status:", error);
    throw error;
  }
};

/* =========================================================
   UPDATE ITEM STATUS
========================================================= */
export const updateOrderItemStatus = async (req, res, next) => {
  try {
    const { orderId, itemId } = req.params;
    const { status } = req.body;

    if (!ITEM_STATUS.includes(status)) {
      return badRequest(res, `Estado inválido. Válidos: ${ITEM_STATUS.join(", ")}`);
    }

    const order = await Order.findById(orderId);
    if (!order) return notFound(res, "Orden no encontrada");

    const item = order.items.id(itemId);
    if (!item) return notFound(res, "Item no encontrado");

    item.status = status;
    if (status === "preparing" && !item.startedAt) {
      item.startedAt = new Date();
    }
    if (status === "ready") {
      item.readyAt = new Date();
    }

    /* ─── Auto estado de orden ─── */
    const allItems = order.items;
    const allServed = allItems.every((i) => i.status === "served");
    const anyPreparing = allItems.some((i) => i.status === "preparing");
    const anyReady = allItems.some((i) => i.status === "ready");

    if (allServed) {
      order.status = "completed";
      order.closedAt = new Date();
    } else if (anyPreparing || anyReady) {
      order.status = "in-progress";
    }

    await order.save();

    const tableId = getTableId(order.table);
    // Actualizar la mesa para reflejar el cambio en el item de la orden
    const updatedTable = await Table.findById(tableId);
    if (updatedTable) {
      io.emit("table:update", updatedTable);
      io.to(`table:${tableId}`).emit("table:update", updatedTable);
    }

    await populateOrderDoc(order);
    emitOrderUpdate(order);

    /* Notificación específica al rol de delivery, a la mesa y al cliente */
    if (status === "ready") {
      io.to("role:bartender").emit("item:ready", { orderId, itemId, item, table: tableId });
      io.to(`table:${tableId}`).emit("item:ready", { orderId, itemId, item, table: tableId });
      if (order.userId) {
        io.to(`user:${order.userId}`).emit("item:ready", { orderId, itemId, item, table: tableId });
      }
    }

    return ok(res, toOrderDTO(order), "Item actualizado");
  } catch (error) {
    throw error;
  }
};

/* ==hrow ==================================================
   DELETE ORDER
========================================================= */
export const deleteOrder = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) return badRequest(res, "ID inválido");

    const order = await Order.findById(id);
    if (!order) return notFound(res, "Orden no encontrada");
    if (order.sessionStatus === "open") return badRequest(res, "No puedes eliminar una orden activa");

    await order.deleteOne();

    emitOrderDelete(order);
    logger.info(`[Order] Eliminada: ${id}`);

    return ok(res, null, "Orden eliminada correctamente");
  } catch (error) {
    throw error;
  }
};

/* =========================================================
   APPLY DISCOUNT
========================================================= */
export const applyDiscount = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const { type, value, items, reason, note } = req.body;

    if (!isValidId(orderId)) return badRequest(res, "ID inválido");

    if (!DISCOUNT_REASONS.includes(reason)) {
      return badRequest(res, `Razón inválida. Válidas: ${DISCOUNT_REASONS.join(", ")}`);
    }

    const order = await Order.findById(orderId);
    if (!order) return notFound(res, "Orden no encontrada");
    if (order.sessionStatus === "closed") return badRequest(res, "La orden está cerrada");

    /* ─── Filtrar items objetivo ─── */
    let targetItems = order.items;

    if (Array.isArray(items) && items.length > 0) {
      const ids = items.map((id) => id.toString());
      targetItems = order.items.filter((i) => i?._id && ids.includes(i._id.toString()));
      if (targetItems.length === 0) return badRequest(res, "Items de descuento inválidos");
    }

    /* ─── Control de permisos para descuentos altos ─── */
    if (type === "PERCENT" && value > 20 && !req.user?.permissions?.APPROVE_DISCOUNT) {
      return forbidden(res, "Requieres permiso APPROVE_DISCOUNT para descuentos mayores al 20%");
    }

    /* ─── Calcular descuento ─── */
    const subtotal = targetItems.reduce((acc, i) => acc + (Number(i.price) || 0) * (Number(i.quantity) || 0), 0);

    if (subtotal <= 0) return badRequest(res, "Subtotal inválido para aplicar descuento");

    let discountAmount = type === "PERCENT"
      ? (subtotal * value) / 100
      : Number(value);

    if (discountAmount <= 0) return badRequest(res, "El descuento debe ser mayor a 0");
    if (discountAmount > subtotal) return badRequest(res, "El descuento no puede superar el subtotal");
    if (discountAmount > order.total) return badRequest(res, "El descuento no puede superar el total de la orden");

    /* ─── Crear documento Discount en DB ─── */
    const orderTotalBefore = order.total;
    const orderTotalAfter = Math.max(0, orderTotalBefore - discountAmount);

    const validatedItems = targetItems.map(i => ({
      product: i.product,
      name: i.name,
      price: i.price,
      quantity: i.quantity,
      subtotal: (i.price * i.quantity)
    }));

    const discountDoc = await Discount.create({
      order: orderId,
      table: order.table || null,
      sessionId: order.sessionId || null,
      items: validatedItems,
      type,
      value: Number(value),
      amountApplied: discountAmount,
      reason,
      note: note || "",
      appliedBy: req.user?.id || null,
      status: "APPLIED",
      orderTotalBefore,
      orderTotalAfter,
      meta: { ip: req.ip },
    });

    /* ─── Aplicar ─── */
    order.discountTotal = (order.discountTotal || 0) + discountAmount;
    const normalizedItemIds = Array.isArray(items)
      ? items.map((id) => id.toString())
      : [];

    order.discounts.push({
      _id: discountDoc._id,
      type,
      value: Number(value),
      amount: discountAmount,
      reason,
      note: note || "",
      items: normalizedItemIds,
      appliedAt: new Date(),
    });

    await order.save();
    await populateOrderDoc(order);
    emitOrderUpdate(order);
    await emitTableSummarySync(order.table);

    await PricingEvent.create({
      type: "DISCOUNT_APPLIED",
      title: "Descuento aplicado a comanda",
      detail: `${req.user?.name || "Personal"} aplicó -$${discountAmount.toFixed(2)} (${reason}) a la orden #${order._id.toString().slice(-4)}.`,
      level: "info",
      createdBy: req.user?.id || null,
    }).catch(() => { });

    logger.info(`[Order] Descuento de $${discountAmount} aplicado a ${orderId}`);

    return ok(res, toOrderDTO(order), `Descuento de $${discountAmount.toFixed(2)} aplicado`);
  } catch (error) {
    throw error;
  }
};

/* =========================================================
   REMOVE DISCOUNT FROM ORDER
   DELETE /orders/:orderId/discount/:discountId
========================================================= */
export const removeOrderDiscount = async (req, res, next) => {
  try {
    const { orderId, discountId } = req.params;
    if (!isValidId(orderId)) return badRequest(res, "ID de orden inválido");

    const order = await Order.findById(orderId);
    if (!order) return notFound(res, "Orden no encontrada");
    if (order.sessionStatus === "closed") {
      return badRequest(res, "No se pueden quitar descuentos de una orden cerrada");
    }

    const entries = Array.isArray(order.discounts) ? order.discounts : [];
    let removedAmount = 0;
    let found = false;

    const remaining = entries.filter((entry) => {
      if (!entry) return false;
      const entryId =
        typeof entry === "object"
          ? entry._id?.toString?.() || entry.promotionId?.toString?.() || ""
          : String(entry);
      if (!found && entryId === String(discountId)) {
        found = true;
        removedAmount = typeof entry === "object" ? Number(entry.amount ?? entry.amountApplied ?? 0) : 0;
        return false;
      }
      return true;
    });

    if (isValidId(discountId)) {
      const discountDoc = await Discount.findById(discountId);
      if (discountDoc && String(discountDoc.order) === String(orderId)) {
        if (!found) {
          removedAmount = Number(discountDoc.amountApplied || 0);
          found = true;
        }
        discountDoc.status = "REJECTED";
        discountDoc.rejectedBy = req.user?.id || null;
        discountDoc.rejectedAt = new Date();
        await discountDoc.save();
      }
    }

    if (!found) {
      return notFound(res, "Descuento no encontrado en esta orden");
    }

    order.discounts = remaining;
    const sumFromEntries = remaining.reduce(
      (sum, entry) => sum + (typeof entry === "object" ? Number(entry.amount ?? entry.amountApplied ?? 0) : 0),
      0
    );
    order.discountTotal =
      remaining.length > 0 && sumFromEntries > 0
        ? Math.round(sumFromEntries * 100) / 100
        : Math.max(0, Math.round(((order.discountTotal || 0) - removedAmount) * 100) / 100);

    await order.save();
    await populateOrderDoc(order);
    emitOrderUpdate(order);
    await emitTableSummarySync(order.table);

    await PricingEvent.create({
      type: "DISCOUNT_REMOVED",
      title: "Descuento revertido en comanda",
      detail: `${req.user?.name || "Personal"} retiró un descuento de -$${removedAmount.toFixed(2)} en la orden #${order._id.toString().slice(-4)}.`,
      level: "warn",
      createdBy: req.user?.id || null,
    }).catch(() => { });

    return ok(res, toOrderDTO(order), "Descuento eliminado correctamente");
  } catch (error) {
    throw error;
  }
};

/* =========================================================
   UPDATE ORDER ITEMS
========================================================= */
export const updateOrderItems = async (req, res, next) => {
  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const { orderId } = req.params;
    const { items } = req.body;

    if (!isValidId(orderId)) return badRequest(res, "ID de orden inválido");
    if (!items || !Array.isArray(items)) return badRequest(res, "Items inválidos");

    const order = await Order.findById(orderId).session(session);
    if (!order) return notFound(res, "Orden no encontrada");
    if (order.status !== "pending") return badRequest(res, "Solo se pueden modificar órdenes en estado pendiente");
    if (order.sessionStatus === "closed") return badRequest(res, "La orden está cerrada");

    /* ─── Validar y procesar items ─── */
    const productIds = items
      .filter(i => i.product && !i.menu)
      .map(i => i.product);

    const products = await Product.find({
      _id: { $in: productIds },
      available: true,
      isActiveForPOS: true,
    }).session(session);

    const productMap = Object.fromEntries(products.map((p) => [p._id.toString(), p]));

    const updatedItems = [];

    for (const item of items) {
      if (item.product && !item.menu) {
        const product = productMap[item.product?.toString()];
        if (!product) throw new Error("Producto inválido o no disponible");

        const dynamicPrice = await calculateProductPrice(product);

        updatedItems.push({
          _id: item._id || new mongoose.Types.ObjectId(),
          product: product._id,
          name: product.name,
          quantity: Math.max(1, Number(item.quantity) || 1),
          price: dynamicPrice,
          type: product.type === "food" ? "food" : "drink",
          status: item.status || "pending",
          notes: item.notes || "",
        });
      } else if (item.menu) {
        const menuProducts = await expandMenuItems(item.menu, session);
        const menu = await Menu.findById(item.menu).session(session);

        updatedItems.push({
          _id: item._id || new mongoose.Types.ObjectId(),
          menu: item.menu,
          name: menu.name,
          quantity: Math.max(1, Number(item.quantity) || 1),
          price: item.price || 0,
          type: "menu",
          status: item.status || "pending",
          notes: item.notes || "",
          menuItems: menuProducts.map(p => p._id),
        });

        for (const product of menuProducts) {
          const dynamicPrice = await calculateProductPrice(product);
          updatedItems.push({
            _id: new mongoose.Types.ObjectId(),
            product: product._id,
            name: product.name,
            quantity: Math.max(1, Number(item.quantity) || 1),
            price: dynamicPrice,
            type: product.type === "food" ? "food" : "drink",
            status: "pending",
            notes: `Parte de menú: ${menu.name}`,
          });
        }
      }
    }

    /* ─── Actualizar orden ─── */
    order.items = updatedItems;
    await order.save({ session });

    /* ─── Activity Log ─── */
    if (req.user?.id) {
      const userLog = await mongoose.model("User").findById(req.user.id).select("name role").lean();
      await ActivityLog.create([{
        userId: req.user.id,
        userName: userLog?.name || "Sistema",
        userRole: userLog?.role || "waiter",
        activityType: "order_items_modified",
        description: `Modificó items de orden ${order._id}`,
        metadata: { itemsCount: updatedItems.length },
        sessionId: order.sessionId,
        orderId: order._id,
        tableId: order.table,
      }], { session });
    }

    await session.commitTransaction();

    // Actualizar la mesa
    const updatedTable = await Table.findById(order.table);
    if (updatedTable) {
      io.emit("table:update", updatedTable);
      io.to(`table:${order.table}`).emit("table:update", updatedTable);
    }

    await populateOrderDoc(order);
    emitOrderUpdate(order);
    logger.info(`[Order] Items modificados: ${order._id}`);

    return ok(res, toOrderDTO(order), "Items de orden actualizados correctamente");

  } catch (error) {
    await session.abortTransaction();
    logger.error("[Order] Error updating order items:", error);
    throw error;
  } finally {
    session.endSession();
  }
};

/* =========================================================
   CLOSE ORDER WITH PAYMENT (Integración con Payment)
========================================================= */
export const closeOrderWithPayment = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const { paymentData } = req.body;

    if (!isValidId(orderId)) return badRequest(res, "ID inválido");

    const order = await Order.findById(orderId);
    if (!order) return notFound(res, "Orden no encontrada");
    if (order.sessionStatus === "closed") return badRequest(res, "La orden ya está cerrada");
    if (order.paymentStatus === "paid") return badRequest(res, "La orden ya está pagada");

    // Esta función es un helper para el payment controller
    // La lógica principal está en payment.controller.js
    // Aquí solo actualizamos el estado de la orden

    order.status = "completed";
    order.closedAt = new Date();

    if (paymentData?.paymentId) {
      order.payment = paymentData.paymentId;
      order.paymentStatus = "paid";
      order.paymentMethod = paymentData.method;
    }

    await order.save();
    emitOrderUpdate(order);

    return ok(res, order, "Orden cerrada correctamente");
  } catch (error) {
    throw error;
  }
};



/* =========================================================
   GET MY ORDER HISTORY
   GET /orders/my-history
   Devuelve el historial de órdenes del usuario autenticado.
   Filtra por userId (campo agregado en createOrder).
   Solo accesible por el propio usuario (protect middleware).
========================================================= */
export const getMyOrderHistory = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) return unauthorized(res, "No autenticado");

    const { limit = 20, page = 1, status } = req.query;
    const skip = (Number(page) - 1) * Number(limit);

    const filter = { userId };
    if (status && ORDER_STATUS.includes(status)) filter.status = status;

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(Number(limit))
        .populate("table", "number location")
        .select("_id status total subtotal discountTotal discounts items createdAt table sessionId notes")
        .lean(),
      Order.countDocuments(filter),
    ]);

    // Mapear a DTO ligero para el cliente — sin información interna
    const data = orders.map((o) => ({
      _id: o._id,
      status: o.status,
      total: o.total ?? 0,
      subtotal: o.subtotal ?? 0,
      discountTotal: o.discountTotal ?? 0,
      discounts: Array.isArray(o.discounts)
        ? o.discounts.map((d) => ({
          promotionName: d?.promotionName || "",
          reason: d?.reason || "OTHER",
          amount: Number(d?.amount || 0),
        }))
        : [],
      itemCount: o.items?.length ?? 0,
      // Solo nombre y cantidad — sin precio interno para cada ítem
      items: (o.items ?? []).map((i) => ({
        name: i.name,
        quantity: i.quantity,
        status: i.status,
      })),
      createdAt: o.createdAt,
      tableNumber: o.table?.number ?? null,
      notes: o.notes || null,
    }));

    return ok(res, { data, total, page: Number(page), limit: Number(limit) });
  } catch (error) {
    logger.error("[Order] Error en getMyOrderHistory:", error);
    throw error;
  }
};

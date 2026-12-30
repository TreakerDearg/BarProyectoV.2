import crypto from "crypto";
import Reward from "../models/Reward.js";
import UserPoints from "../models/UserPoints.js";
import User from "../models/User.js";
import Order from "../models/Order.js";
import { addPoints, deductPoints } from "../utils/points.js";
import { ok, created, badRequest, notFound, forbidden } from "../utils/response.js";
import { logger } from "../config/logger.js";

const REWARD_ALLOWED_FIELDS = [
  "name",
  "description",
  "image",
  "pointsCost",
  "category",
  "product",
  "discountPercent",
  "stock",
  "active",
  "validFrom",
  "validUntil",
];

const pickRewardPayload = (body = {}) => {
  const out = {};
  for (const key of REWARD_ALLOWED_FIELDS) {
    if (body[key] !== undefined) {
      out[key] = body[key];
    }
  }
  return out;
};

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export const generateVoucherCode = () => {
  const bytes = crypto.randomBytes(6);
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `REW-${suffix}`;
};

const generateUniqueVoucherCode = async () => {
  for (let attempt = 0; attempt < 8; attempt++) {
    const candidate = generateVoucherCode();
    const exists = await Reward.exists({ "redemptions.code": candidate });
    if (!exists) return candidate;
  }
  return `REW-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
};

/* =========================================================
   GET PUBLIC REWARDS (Cliente Web / Mobile)
   Active, non-deleted, within valid date window
========================================================= */
export const getPublicRewards = async (req, res, next) => {
  try {
    const now = new Date();

    const rewards = await Reward.find({ active: true, deleted: false })
      .populate("product", "name price category type isAvailable image")
      .lean();

    // Filter by date window
    const filtered = rewards.filter((r) => {
      if (r.validFrom && new Date(r.validFrom) > now) return false;
      if (r.validUntil && new Date(r.validUntil) < now) return false;
      return true;
    });

    return ok(res, filtered);
  } catch (error) { next(error); }
};

/* =========================================================
   GET ALL REWARDS (Admin Desktop)
========================================================= */
export const getRewards = async (req, res, next) => {
  try {
    const rewards = await Reward.find({ deleted: false })
      .populate("product", "name price category type isAvailable image")
      .sort({ createdAt: -1 })
      .lean();
    return ok(res, rewards);
  } catch (error) { next(error); }
};

/* =========================================================
   CREATE REWARD
========================================================= */
export const createReward = async (req, res, next) => {
  try {
    const payload = pickRewardPayload(req.body);

    if (!payload.name || !String(payload.name).trim()) {
      return badRequest(res, "El nombre es requerido");
    }
    if (!payload.pointsCost || Number(payload.pointsCost) < 1) {
      return badRequest(res, "El costo en puntos debe ser mayor a 0");
    }

    const reward = await Reward.create(payload);
    const populated = await Reward.findById(reward._id)
      .populate("product", "name price category type isAvailable image")
      .lean();

    logger.info(`[Reward] Recompensa creada: ${reward.name} (${reward._id})`);
    return created(res, populated);
  } catch (error) { next(error); }
};

/* =========================================================
   UPDATE REWARD
========================================================= */
export const updateReward = async (req, res, next) => {
  try {
    const { id } = req.params;
    const payload = pickRewardPayload(req.body);

    const reward = await Reward.findOneAndUpdate(
      { _id: id, deleted: false },
      { $set: payload },
      { returnDocument: "after", runValidators: true }
    ).populate("product", "name price category type isAvailable image");

    if (!reward) return notFound(res, "Recompensa no encontrada");

    logger.info(`[Reward] Recompensa actualizada: ${reward.name} (${id})`);
    return ok(res, reward);
  } catch (error) { next(error); }
};

/* =========================================================
   DELETE REWARD (soft-delete)
========================================================= */
export const deleteReward = async (req, res, next) => {
  try {
    const { id } = req.params;

    const reward = await Reward.findOneAndUpdate(
      { _id: id, deleted: false },
      { deleted: true, active: false },
      { returnDocument: 'after' }
    );

    if (!reward) return notFound(res, "Recompensa no encontrada");

    logger.info(`[Reward] Recompensa eliminada: ${id}`);
    return ok(res, { id, deleted: true });
  } catch (error) { next(error); }
};

/* =========================================================
   GET MY POINTS (Cliente)
========================================================= */
export const getMyPoints = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const doc = await UserPoints.findOne({ user: userId }).lean();

    if (!doc) {
      return ok(res, { balance: 0, totalEarned: 0, totalRedeemed: 0, movements: [] });
    }

    const last20 = (doc.movements || []).slice(-20).reverse();

    return ok(res, {
      balance: doc.balance,
      totalEarned: doc.totalEarned,
      totalRedeemed: doc.totalRedeemed,
      movements: last20,
    });
  } catch (error) { next(error); }
};

/* =========================================================
   REDEEM REWARD (Generación de Cupón desde App / Cliente)
========================================================= */
export const redeemReward = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const now = new Date();

    const reward = await Reward.findOne({ _id: id, active: true, deleted: false })
      .populate("product", "name price category type isAvailable image");
    if (!reward) return notFound(res, "Recompensa no encontrada o inactiva");

    // Date validation
    if (reward.validFrom && new Date(reward.validFrom) > now) {
      return badRequest(res, "Esta recompensa aún no está disponible");
    }
    if (reward.validUntil && new Date(reward.validUntil) < now) {
      return badRequest(res, "Esta recompensa ha expirado");
    }

    // Stock validation
    if (reward.stock !== -1 && reward.stock <= 0) {
      return badRequest(res, "Recompensa agotada");
    }

    // Deduct points (throws if insufficient balance)
    const updatedPoints = await deductPoints(
      userId,
      reward.pointsCost,
      `Canje: ${reward.name}`,
      reward._id,
      "Reward"
    );

    // Generar código alfanumérico único de canje
    const voucherCode = await generateUniqueVoucherCode();

    // Push redemption record
    const redemptionItem = {
      user: userId,
      redeemedAt: now,
      orderId: null,
      code: voucherCode,
      status: "pending",
      claimedAt: null,
      claimedBy: null,
    };
    reward.redemptions.push(redemptionItem);

    // Decrement stock if finite
    if (reward.stock !== -1) {
      reward.stock -= 1;
      if (reward.stock <= 0) reward.active = false;
    }

    await reward.save();

    logger.info(`[Reward] Cupón generado: ${voucherCode} por usuario ${userId} para recompensa ${reward.name}`);

    return ok(res, {
      success: true,
      voucherCode,
      redemption: redemptionItem,
      newBalance: updatedPoints.balance,
      reward: reward.toObject(),
    });
  } catch (error) {
    if (error.message === "Saldo de puntos insuficiente") {
      return badRequest(res, error.message);
    }
    next(error);
  }
};

/* =========================================================
   VALIDATE VOUCHER (Validación en Barra / TPV)
========================================================= */
export const validateVoucher = async (req, res, next) => {
  try {
    const rawCode = req.query.code || req.body.code;
    if (!rawCode) return badRequest(res, "Código de cupón requerido");

    const code = rawCode.trim().toUpperCase();

    const reward = await Reward.findOne({
      "redemptions.code": code,
      deleted: false,
    }).populate("product", "name price category type isAvailable image");

    if (!reward) {
      return notFound(res, `No se encontró ningún cupón con el código ${code}`);
    }

    const redemption = reward.redemptions.find((r) => r.code === code);
    if (!redemption) {
      return notFound(res, "Cupón no encontrado en los registros");
    }

    const user = await User.findById(redemption.user).select("name email phone avatar");

    const itemCategoryLabel =
      reward.category === "drink" ? "Bebida" :
        reward.category === "food" ? "Comida" :
          reward.category === "discount" ? "Descuento" : "Experiencia";

    return ok(res, {
      valid: redemption.status === "pending",
      code: redemption.code,
      status: redemption.status,
      redeemedAt: redemption.redeemedAt,
      claimedAt: redemption.claimedAt,
      reward: {
        _id: reward._id,
        name: reward.name,
        category: reward.category,
        categoryLabel: itemCategoryLabel,
        pointsCost: reward.pointsCost,
        discountPercent: reward.discountPercent || 0,
        image: reward.image,
        product: reward.product,
      },
      user: user || { name: "Cliente no registrado" },
    });
  } catch (error) {
    logger.error("[Reward] Error al validar cupón:", error);
    next(error);
  }
};

/* =========================================================
   GET MY VOUCHERS (Cliente Mobile / Web)
========================================================= */
export const getMyVouchers = async (req, res, next) => {
  try {
    const userId = String(req.user.id || req.user._id);

    const rewards = await Reward.find({
      "redemptions.user": userId,
    })
      .populate("product", "name price category image")
      .lean();

    const vouchers = [];
    for (const reward of rewards) {
      for (const red of reward.redemptions || []) {
        if (String(red.user) !== userId) continue;
        vouchers.push({
          redemptionId: red._id,
          code: red.code || "S/C",
          status: red.status || "pending",
          redeemedAt: red.redeemedAt,
          claimedAt: red.claimedAt || null,
          orderId: red.orderId || null,
          reward: {
            _id: reward._id,
            name: reward.name,
            description: reward.description || "",
            category: reward.category,
            pointsCost: reward.pointsCost,
            discountPercent: reward.discountPercent || 0,
            image: reward.image || null,
            product: reward.product || null,
          },
        });
      }
    }

    vouchers.sort((a, b) => new Date(b.redeemedAt) - new Date(a.redeemedAt));
    return ok(res, vouchers);
  } catch (error) {
    logger.error("[Reward] Error al obtener cupones del usuario:", error);
    next(error);
  }
};

/* =========================================================
   CLAIM VOUCHER (Canjear en Barra y Agregar a Comanda)
========================================================= */
export const claimVoucher = async (req, res, next) => {
  try {
    const { code: rawCode, orderId } = req.body;
    if (!rawCode) return badRequest(res, "Código de cupón requerido");

    const code = rawCode.trim().toUpperCase();

    const reward = await Reward.findOne({
      "redemptions.code": code,
      deleted: false,
    }).populate("product");

    if (!reward) return notFound(res, "Cupón no encontrado");

    const redemption = reward.redemptions.find((r) => r.code === code);
    if (!redemption) return notFound(res, "Cupón no registrado");

    if (redemption.status === "claimed") {
      return badRequest(res, `El cupón ${code} ya fue canjeado el ${new Date(redemption.claimedAt).toLocaleString()}`);
    }
    if (redemption.status === "cancelled") {
      return badRequest(res, `El cupón ${code} ha sido cancelado`);
    }

    // Marcar como entregado/canjeado
    redemption.status = "claimed";
    redemption.claimedAt = new Date();
    redemption.claimedBy = req.user?.id || null;

    let updatedOrder = null;

    // Si se pasa orderId, aplicar descuento real o adjuntar ítem de cortesía
    if (orderId) {
      const order = await Order.findById(orderId);
      if (order) {
        if (reward.category === "discount" && reward.discountPercent > 0) {
          const baseSubtotal = order.items.reduce(
            (acc, item) => acc + (Number(item.price) || 0) * (Number(item.quantity) || 0),
            0
          );
          const discountAmount = Math.round((baseSubtotal * reward.discountPercent) / 100);
          order.discounts = Array.isArray(order.discounts) ? order.discounts : [];
          order.discounts.push({
            type: "percentage",
            value: reward.discountPercent,
            amount: discountAmount,
            reason: "LOYALTY",
            note: `Cupón fidelidad #${code}: ${reward.name} (-${reward.discountPercent}%)`,
            promotionName: reward.name,
            appliedAt: new Date(),
          });
          order.discountTotal = (Number(order.discountTotal) || 0) + discountAmount;
          redemption.orderId = order._id;
          await order.save();
          updatedOrder = order;
        } else {
          const itemCategoryLabel =
            reward.category === "drink" ? "Bebida" :
              reward.category === "food" ? "Comida" : "Experiencia";

          const rewardOrderItem = {
            product: reward.product?._id || null,
            name: `CANJE: ${reward.name} [${itemCategoryLabel}]`,
            quantity: 1,
            price: 0,
            type: reward.category === "food" ? "food" : "drink",
            isReward: true,
            rewardId: reward._id,
            rewardCode: code,
            rewardCategory: reward.category,
            status: "pending",
            notes: `Canje de fidelidad #${code} (Costo: ${reward.pointsCost} pts)`,
          };

          order.items.push(rewardOrderItem);
          redemption.orderId = order._id;
          await order.save();
          updatedOrder = order;
        }
      }
    }

    await reward.save();

    logger.info(`[Reward] Cupón ${code} canjeado y procesado por ${req.user?.name || req.user?.id}`);

    return ok(res, {
      success: true,
      code,
      status: "claimed",
      claimedAt: redemption.claimedAt,
      rewardName: reward.name,
      order: updatedOrder,
    }, "Cupón canjeado exitosamente");
  } catch (error) {
    logger.error("[Reward] Error al procesar canje:", error);
    next(error);
  }
};

/* =========================================================
   CANCEL VOUCHER (Cancela cupón pendiente y reembolsa puntos/stock)
========================================================= */
export const cancelVoucher = async (req, res, next) => {
  try {
    const rawCode = req.body?.code || req.params?.code;
    if (!rawCode) return badRequest(res, "Código de cupón requerido");

    const code = String(rawCode).trim().toUpperCase();
    const reward = await Reward.findOne({ "redemptions.code": code });
    if (!reward) return notFound(res, "Cupón no encontrado");

    const redemption = reward.redemptions.find((r) => r.code === code);
    if (!redemption) return notFound(res, "Cupón no encontrado");

    const requesterId = String(req.user?.id || req.user?._id || "");
    const isStaff = ["admin", "manager", "bartender", "waiter", "cashier"].includes(req.user?.role);
    const isOwner = String(redemption.user) === requesterId;
    if (!isStaff && !isOwner) {
      return forbidden(res, "No tienes permiso para cancelar este cupón");
    }

    if (redemption.status !== "pending") {
      return badRequest(res, `Solo se pueden cancelar cupones pendientes (estado actual: ${redemption.status})`);
    }

    redemption.status = "cancelled";
    redemption.claimedAt = new Date();
    redemption.claimedBy = requesterId || null;

    if (reward.stock !== -1) {
      reward.stock = Math.max(0, reward.stock) + 1;
      if (!reward.active && !reward.deleted) reward.active = true;
    }

    await reward.save();

    const updatedPoints = await addPoints(
      redemption.user,
      reward.pointsCost,
      `Reembolso cupón #${code}: ${reward.name}`,
      reward._id,
      "Reward"
    );

    logger.info(`[Reward] Cupón ${code} cancelado y ${reward.pointsCost} pts reembolsados a ${redemption.user}`);

    return ok(
      res,
      {
        success: true,
        code,
        status: "cancelled",
        refundedPoints: reward.pointsCost,
        newBalance: updatedPoints?.balance ?? null,
      },
      `Cupón #${code} cancelado. Se reembolsaron ${reward.pointsCost} pts.`
    );
  } catch (error) {
    logger.error("[Reward] Error al cancelar cupón:", error);
    next(error);
  }
};

/* =========================================================
   GET REDEMPTIONS HISTORY (Auditoría Admin)
========================================================= */
export const getRedemptionsHistory = async (req, res, next) => {
  try {
    const rewards = await Reward.find({ "redemptions.0": { $exists: true } })
      .populate("product", "name price category image")
      .populate("redemptions.user", "name email phone avatar")
      .populate("redemptions.claimedBy", "name email role")
      .lean();

    const flatRedemptions = [];

    rewards.forEach((reward) => {
      reward.redemptions.forEach((red) => {
        flatRedemptions.push({
          redemptionId: red._id,
          code: red.code || "S/C",
          status: red.status || "claimed",
          redeemedAt: red.redeemedAt,
          claimedAt: red.claimedAt,
          orderId: red.orderId,
          user: red.user || { name: "Cliente" },
          claimedBy: red.claimedBy,
          reward: {
            _id: reward._id,
            name: reward.name,
            pointsCost: reward.pointsCost,
            category: reward.category,
            product: reward.product,
          },
        });
      });
    });

    // Ordenar de más reciente a más antiguo
    flatRedemptions.sort((a, b) => new Date(b.redeemedAt) - new Date(a.redeemedAt));

    return ok(res, flatRedemptions);
  } catch (error) {
    logger.error("[Reward] Error al obtener historial de canjes:", error);
    next(error);
  }
};

/* =========================================================
   GET REWARDS KPIS (Métricas del Programa)
========================================================= */
export const getRewardsKpis = async (req, res, next) => {
  try {
    const [rewards, pointsDocs] = await Promise.all([
      Reward.find({ deleted: false }).lean(),
      UserPoints.find().lean(),
    ]);

    const totalActiveRewards = rewards.filter((r) => r.active).length;

    let totalPointsInCirculation = 0;
    let totalPointsEarnedHistorical = 0;
    let totalPointsRedeemedHistorical = 0;

    pointsDocs.forEach((doc) => {
      totalPointsInCirculation += doc.balance || 0;
      totalPointsEarnedHistorical += doc.totalEarned || 0;
      totalPointsRedeemedHistorical += doc.totalRedeemed || 0;
    });

    let totalRedemptionsCount = 0;
    let claimedCount = 0;
    let cancelledCount = 0;
    const popularityMap = {};

    rewards.forEach((r) => {
      const redCount = (r.redemptions || []).length;
      totalRedemptionsCount += redCount;
      (r.redemptions || []).forEach((red) => {
        if (red.status === "claimed") claimedCount++;
        else if (red.status === "cancelled") cancelledCount++;
      });
      popularityMap[r.name] = (popularityMap[r.name] || 0) + redCount;
    });

    const topRewards = Object.entries(popularityMap)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    return ok(res, {
      totalActiveRewards,
      totalRewards: rewards.length,
      totalPointsInCirculation,
      totalPointsEarnedHistorical,
      totalPointsRedeemedHistorical,
      totalRedemptionsCount,
      claimedCount,
      cancelledCount,
      pendingCount: Math.max(0, totalRedemptionsCount - claimedCount - cancelledCount),
      topRewards,
    });
  } catch (error) {
    logger.error("[Reward] Error al obtener KPIs de recompensas:", error);
    next(error);
  }
};

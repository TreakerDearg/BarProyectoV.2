import UserPoints from "../models/UserPoints.js";
import SystemConfig from "../models/SystemConfig.js";

let loyaltyCache = null;
let loyaltyCacheExp = 0;

export async function getLoyaltyConfig() {
  const now = Date.now();
  if (loyaltyCache && now < loyaltyCacheExp) return loyaltyCache;
  try {
    const cfg = await SystemConfig.findOne().select("loyalty").lean();
    loyaltyCache = cfg?.loyalty || {
      isActive: true,
      pointsPerCurrencyUnit: 0.01,
      welcomeBonusPoints: 50,
      pointsExpiryDays: 365,
      minRedemptionPoints: 50,
    };
  } catch {
    loyaltyCache = {
      isActive: true,
      pointsPerCurrencyUnit: 0.01,
      welcomeBonusPoints: 50,
      pointsExpiryDays: 365,
      minRedemptionPoints: 50,
    };
  }
  loyaltyCacheExp = now + 30_000;
  return loyaltyCache;
}

export async function calculateLoyaltyPoints(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num) || num <= 0) return 0;
  const loyalty = await getLoyaltyConfig();
  if (loyalty.isActive === false) return 0;
  const rate = Number(loyalty.pointsPerCurrencyUnit ?? 0.01);
  if (!Number.isFinite(rate) || rate <= 0) return 0;
  return Math.max(0, Math.floor(num * rate));
}

export async function addPoints(userId, amount, description = "", refId = null, refModel = null) {
  if (!userId || amount <= 0) return null;
  return UserPoints.findOneAndUpdate(
    { user: userId },
    {
      $inc: { balance: amount, totalEarned: amount },
      $push: { movements: { type: "earn", amount, description, ref: refId, refModel } },
    },
    { upsert: true, returnDocument: "after" }
  );
}

export async function deductPoints(userId, amount, description = "", refId = null, refModel = null) {
  const doc = await UserPoints.findOne({ user: userId });
  if (!doc || doc.balance < amount) throw new Error("Saldo de puntos insuficiente");
  doc.balance -= amount;
  doc.totalRedeemed += amount;
  doc.movements.push({ type: "redeem", amount: -amount, description, ref: refId, refModel });
  if (doc.movements.length > 100) doc.movements = doc.movements.slice(-100);
  return doc.save();
}

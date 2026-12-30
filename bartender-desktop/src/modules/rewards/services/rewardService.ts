import api from "../../../services/api";
import { extractApiErrorMessage } from "../../../utils/apiError";
import type {
  Reward,
  UserPointsSummary,
  RedeemResult,
  VoucherValidationResult,
  RedemptionRecord,
  RewardsKPIs,
} from "../types/reward";

const BASE = "/rewards";

const safeRequest = async <T>(promise: Promise<{ data: unknown }>): Promise<T> => {
  try {
    const { data } = await promise;
    return data as T;
  } catch (error: unknown) {
    throw new Error(extractApiErrorMessage(error, "Error inesperado en el servicio de recompensas."));
  }
};

export const getRewards = async (): Promise<Reward[]> => {
  const data = await safeRequest<Reward[]>(api.get(BASE));
  return Array.isArray(data) ? data : [];
};

export const createReward = async (data: Partial<Reward>): Promise<Reward> => {
  return safeRequest<Reward>(api.post(BASE, data));
};

export const updateReward = async (id: string, data: Partial<Reward>): Promise<Reward> => {
  if (!id) throw new Error("ID inválido");
  return safeRequest<Reward>(api.patch(`${BASE}/${id}`, data));
};

export const deleteReward = async (id: string): Promise<{ id: string; deleted: boolean }> => {
  if (!id) throw new Error("ID inválido");
  return safeRequest(api.delete(`${BASE}/${id}`));
};

export const getMyPoints = async (): Promise<UserPointsSummary> => {
  return safeRequest<UserPointsSummary>(api.get(`${BASE}/my-points`));
};

export const redeemReward = async (id: string): Promise<RedeemResult> => {
  if (!id) throw new Error("ID inválido");
  return safeRequest<RedeemResult>(api.post(`${BASE}/redeem/${id}`));
};

export const validateVoucher = async (code: string): Promise<VoucherValidationResult> => {
  if (!code) throw new Error("Código requerido");
  return safeRequest<VoucherValidationResult>(api.post(`${BASE}/voucher/validate`, { code }));
};

export const claimVoucher = async (
  code: string,
  orderId?: string
): Promise<{ success: boolean; message: string; order?: unknown }> => {
  if (!code) throw new Error("Código requerido");
  return safeRequest(api.post(`${BASE}/voucher/claim`, { code, orderId }));
};

export const cancelVoucher = async (
  code: string
): Promise<{ success: boolean; code: string; refundedPoints: number; newBalance: number | null }> => {
  if (!code) throw new Error("Código requerido");
  return safeRequest(api.post(`${BASE}/voucher/cancel`, { code }));
};

export const getRedemptionsHistory = async (): Promise<RedemptionRecord[]> => {
  const data = await safeRequest<RedemptionRecord[]>(api.get(`${BASE}/redemptions`));
  return Array.isArray(data) ? data : [];
};

export const getRewardsKpis = async (): Promise<RewardsKPIs> => {
  return safeRequest<RewardsKPIs>(api.get(`${BASE}/kpis`));
};

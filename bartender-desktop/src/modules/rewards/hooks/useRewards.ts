import { useState, useCallback, useEffect } from "react";
import {
  getRewards,
  createReward as createRewardService,
  updateReward as updateRewardService,
  deleteReward as deleteRewardService,
  getRewardsKpis as getRewardsKpisService,
  getRedemptionsHistory as getRedemptionsHistoryService,
  validateVoucher as validateVoucherService,
  claimVoucher as claimVoucherService,
  cancelVoucher as cancelVoucherService,
} from "../services/rewardService";
import { extractApiErrorMessage } from "../../../utils/apiError";
import type {
  Reward,
  RewardsKPIs,
  RedemptionRecord,
  VoucherValidationResult,
} from "../types/reward";

export const useRewards = () => {
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [kpis, setKpis] = useState<RewardsKPIs | null>(null);
  const [redemptions, setRedemptions] = useState<RedemptionRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchRewards = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getRewards();
      setRewards(data);
    } catch (err: unknown) {
      setError(extractApiErrorMessage(err, "Error al cargar el catálogo de recompensas."));
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchKpis = useCallback(async () => {
    try {
      const data = await getRewardsKpisService();
      setKpis(data);
    } catch {
      // mantener métricas previas
    }
  }, []);

  const fetchRedemptions = useCallback(async () => {
    try {
      const data = await getRedemptionsHistoryService();
      setRedemptions(data);
    } catch {
      // mantener historial previo
    }
  }, []);

  const refreshAll = useCallback(async () => {
    await Promise.all([fetchRewards(), fetchKpis(), fetchRedemptions()]);
  }, [fetchRewards, fetchKpis, fetchRedemptions]);

  const createReward = useCallback(
    async (data: Partial<Reward>) => {
      const reward = await createRewardService(data);
      setRewards((prev) => [reward, ...prev]);
      void fetchKpis();
      return reward;
    },
    [fetchKpis]
  );

  const updateReward = useCallback(
    async (id: string, data: Partial<Reward>) => {
      const updated = await updateRewardService(id, data);
      setRewards((prev) => prev.map((r) => (r._id === id ? updated : r)));
      void fetchKpis();
      return updated;
    },
    [fetchKpis]
  );

  const deleteReward = useCallback(
    async (id: string) => {
      await deleteRewardService(id);
      setRewards((prev) => prev.filter((r) => r._id !== id));
      void fetchKpis();
    },
    [fetchKpis]
  );

  const toggleActive = useCallback(
    async (id: string, currentActive: boolean) => {
      return updateReward(id, { active: !currentActive });
    },
    [updateReward]
  );

  const validateVoucher = useCallback(
    async (code: string): Promise<VoucherValidationResult> => {
      return validateVoucherService(code);
    },
    []
  );

  const claimVoucher = useCallback(
    async (code: string, orderId?: string) => {
      const res = await claimVoucherService(code, orderId);
      await Promise.all([fetchKpis(), fetchRedemptions()]);
      return res;
    },
    [fetchKpis, fetchRedemptions]
  );

  const cancelVoucher = useCallback(
    async (code: string) => {
      const res = await cancelVoucherService(code);
      await Promise.all([fetchRewards(), fetchKpis(), fetchRedemptions()]);
      return res;
    },
    [fetchRewards, fetchKpis, fetchRedemptions]
  );

  useEffect(() => {
    void refreshAll();
  }, [refreshAll]);

  return {
    rewards,
    kpis,
    redemptions,
    loading,
    error,
    actions: {
      refreshAll,
      fetchRewards,
      fetchKpis,
      fetchRedemptions,
      createReward,
      updateReward,
      deleteReward,
      toggleActive,
      validateVoucher,
      claimVoucher,
      cancelVoucher,
    },
  };
};

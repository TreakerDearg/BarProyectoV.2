import { useCallback, useEffect, useState } from "react";
import { pricingService } from "../../discounts/services/pricingService";

export function useDynamicPricing(enabled: boolean = true) {
  const [multiplier, setMultiplier] = useState(1.0);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    setError(false);
    try {
      const value = await pricingService.getGlobalMultiplier();
      setMultiplier(Number(value) || 1.0);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    load();
  }, [enabled, load]);

  return { multiplier, loading, error, reload: load };
}

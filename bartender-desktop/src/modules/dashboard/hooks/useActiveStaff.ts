import { useCallback, useEffect, useState } from "react";
import {
  getTodayAttendance,
  type TodayAttendanceStats,
} from "../../admin/services/attendanceService";
import { formatTime } from "../utils/formatters";

export function useActiveStaff(enabled: boolean = true) {
  const [stats, setStats] = useState<TodayAttendanceStats | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState(false);
  const [lastRefresh, setLastRefresh] = useState<string | null>(null);

  const load = useCallback(
    async (silent = false) => {
      if (!enabled) return;
      if (!silent) setLoading(true);
      setError(false);
      try {
        const data = await getTodayAttendance();
        setStats(data);
        setLastRefresh(formatTime(new Date()));
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    },
    [enabled]
  );

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    load();
    const interval = setInterval(() => load(true), 60_000);
    return () => clearInterval(interval);
  }, [enabled, load]);

  const activeEmployees = stats?.employees.filter((e) => !e.checkOut?.time) ?? [];

  return {
    stats,
    activeEmployees,
    loading,
    error,
    lastRefresh,
    reload: () => load(false),
  };
}

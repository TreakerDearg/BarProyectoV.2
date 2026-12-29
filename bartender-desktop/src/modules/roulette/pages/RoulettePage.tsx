import { useEffect, useRef, useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { useRoulette } from "../hooks/useRoulette";
import { useRouletteAudio } from "../hooks/useRouletteAudio";
import { useToast } from "../hooks/useToast";
import { rouletteSocket } from "../services/rouletteService";
import type { RouletteTab } from "../types/roulette";
import RouletteTopBar from "../components/RouletteTopBar";
import RouletteKpiStrip from "../components/RouletteKpiStrip";
import RouletteStageView from "../components/stage/RouletteStageView";
import CalibrationView from "../components/calibration/CalibrationView";
import PoolManagementView from "../components/pool/PoolManagementView";
import PityAndAuditView from "../components/audit/PityAndAuditView";
import RouletteTutorial from "../components/RouletteTutorial";
import JackpotBanner from "../components/JackpotBanner";
import ToastContainer from "../components/ToastNotification";

export default function RoulettePage() {
  const {
    drinks,
    wheelSlices,
    config,
    setConfig,
    logs,
    loading,
    loadError,
    phase,
    revealedResult,
    targetAngle,
    onWheelLanded,
    lastResult,
    actions,
  } = useRoulette();

  const { playTick, playImpact, playFanfare, isMuted, toggleMute } = useRouletteAudio();
  const { toasts, removeToast, success, error } = useToast();

  const [activeTab, setActiveTab] = useState<RouletteTab>("stage");
  const [showTutorial, setShowTutorial] = useState(false);
  const [jackpot, setJackpot] = useState<{ drinkName: string } | null>(null);

  useEffect(() => {
    const offJackpot = rouletteSocket.onJackpot((data) => {
      setJackpot({ drinkName: data.drinkName });
    });
    return () => offJackpot();
  }, []);

  // Audio ticks while wheel spins
  const tickRafRef = useRef<number | null>(null);
  const spinStartRef = useRef<number>(0);

  useEffect(() => {
    const isSpinning = phase === "spinning" || phase === "revealing";
    if (!isSpinning) {
      if (tickRafRef.current !== null) {
        cancelAnimationFrame(tickRafRef.current);
        tickRafRef.current = null;
      }
      return;
    }

    spinStartRef.current = performance.now();
    let lastTick = 0;

    const tickLoop = (now: number) => {
      const elapsed = (now - spinStartRef.current) / 1000;
      const speed = Math.max(0.1, 1 - elapsed / 6);
      const interval = (0.06 + (1 - speed) * 0.45) * 1000;
      if (now - lastTick >= interval) {
        playTick(speed);
        lastTick = now;
      }
      tickRafRef.current = requestAnimationFrame(tickLoop);
    };

    tickRafRef.current = requestAnimationFrame(tickLoop);
    return () => {
      if (tickRafRef.current !== null) {
        cancelAnimationFrame(tickRafRef.current);
        tickRafRef.current = null;
      }
    };
  }, [phase, playTick]);

  // Audio impact & fanfare
  const prevPhaseRef = useRef(phase);
  useEffect(() => {
    if (prevPhaseRef.current !== "landing" && phase === "landing") {
      playImpact();
    }
    if (prevPhaseRef.current !== "revealed" && phase === "revealed" && revealedResult?.result?.rarity) {
      playFanfare(revealedResult.result.rarity);
    }
    prevPhaseRef.current = phase;
  }, [phase, revealedResult, playImpact, playFanfare]);

  const handleNotify = (type: "success" | "error", title: string, message: string) => {
    if (type === "success") success(title, message);
    else error(title, message);
  };

  const activeCount = drinks.filter((d) => d && d.active).length;

  return (
    <div className="w-full space-y-4 pb-6">
      <JackpotBanner
        visible={!!jackpot}
        drinkName={jackpot?.drinkName ?? ""}
        onClose={() => setJackpot(null)}
      />

      <RouletteTopBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        activeCount={activeCount}
        totalCount={drinks.length}
        isMuted={isMuted}
        onToggleMute={toggleMute}
        onOpenTutorial={() => setShowTutorial(true)}
        onRefresh={() => actions.load(false)}
        loading={loading}
      />

      <RouletteKpiStrip drinks={drinks} lastResult={lastResult} />

      {loadError && (
        <div
          role="alert"
          className="rounded-[var(--dash-radius-panel)] border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] px-4 py-3 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--dash-danger-text)]">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            onClick={() => actions.load(false)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] border border-[var(--dash-danger-border)] bg-[var(--dash-surface)] text-xs font-medium text-[var(--dash-text)]"
          >
            <RefreshCw size={12} aria-hidden="true" />
            <span>Reintentar</span>
          </button>
        </div>
      )}

      {loading && drinks.length === 0 ? (
        <div className="rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border)] py-20 flex flex-col items-center justify-center gap-3">
          <div className="w-9 h-9 rounded-full border-2 border-[var(--dash-border)] border-t-[var(--dash-gold)] animate-spin" />
          <p className="text-xs font-medium text-[var(--dash-text-muted)]">
            Cargando configuración y pool de ruleta...
          </p>
        </div>
      ) : activeTab === "stage" ? (
        <RouletteStageView
          drinks={drinks}
          slices={wheelSlices}
          phase={phase}
          targetAngle={targetAngle}
          revealedResult={revealedResult}
          onWheelLanded={onWheelLanded}
          onSpin={actions.spin}
          onNavigateTab={setActiveTab}
        />
      ) : activeTab === "calibrate" ? (
        <CalibrationView
          drinks={drinks}
          config={config}
          logs={logs}
          onUpdate={actions.update}
          onBatchUpdate={actions.batchUpdate}
          onNavigateTab={setActiveTab}
          onNotify={handleNotify}
        />
      ) : activeTab === "pool" ? (
        <PoolManagementView
          drinks={drinks}
          config={config}
          onCreate={actions.create}
          onUpdate={actions.update}
          onRemove={actions.remove}
          onNotify={handleNotify}
        />
      ) : (
        <PityAndAuditView
          config={config}
          logs={logs}
          onConfigSaved={setConfig}
          onRefreshLogs={actions.refreshLogs}
        />
      )}

      <RouletteTutorial isOpen={showTutorial} onClose={() => setShowTutorial(false)} />
      <ToastContainer toasts={toasts} onClose={removeToast} />
    </div>
  );
}

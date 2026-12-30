import { useState } from "react";
import { RefreshCw, Shield, X, Loader2 } from "lucide-react";
import AuditLogSystem, { type AuditLog } from "../../../../components/shared/AuditLogSystem";
import api from "../../../../services/api";
import { extractApiErrorMessage } from "../../../../utils/apiError";

interface AuditSettingsTabProps {
  logs: AuditLog[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onExport: () => Promise<void>;
  onNotify: (type: "success" | "error", message: string) => void;
}

export default function AuditSettingsTab({
  logs,
  loading,
  onRefresh,
  onExport,
  onNotify,
}: AuditSettingsTabProps) {
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [beforeDate, setBeforeDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split("T")[0];
  });
  const [clearing, setClearing] = useState(false);

  const handleClear = async () => {
    setClearing(true);
    try {
      const res = await api.delete("/audit/clear", { data: { beforeDate } });
      const deletedCount = Number((res as { data?: { deletedCount?: number } })?.data?.deletedCount ?? 0);
      setClearModalOpen(false);
      await onRefresh();
      onNotify("success", `Se depuraron ${deletedCount} registros anteriores a ${beforeDate}.`);
    } catch (err) {
      onNotify("error", extractApiErrorMessage(err, "No se pudieron depurar los registros."));
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-[var(--dash-shadow-card)]">
        <div className="flex items-center gap-2.5">
          <Shield size={17} className="text-[var(--dash-accent-text)]" aria-hidden="true" />
          <div>
            <h2 className="text-sm font-semibold text-[var(--dash-text)]">Auditoría en vivo</h2>
            <p className="text-xs text-[var(--dash-text-muted)]">
              Eventos reales de MongoDB con exportación a Excel fiel a la base de datos.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void onRefresh()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-elevated)] text-xs font-medium text-[var(--dash-text)] self-start sm:self-auto"
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} aria-hidden="true" />
          Actualizar
        </button>
      </div>

      <AuditLogSystem
        logs={logs}
        onExport={() => void onExport()}
        onClear={() => setClearModalOpen(true)}
      />

      {clearModalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70">
          <div className="w-full max-w-md rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border-strong)] shadow-[var(--dash-shadow-popover)] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--dash-text)]">Depurar registros antiguos</h3>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setClearModalOpen(false)}
                className="p-1 rounded text-[var(--dash-text-muted)]"
              >
                <X size={16} />
              </button>
            </div>
            <div>
              <label htmlFor="audit-before" className="block text-xs text-[var(--dash-text-secondary)] mb-1.5">
                Eliminar registros anteriores a:
              </label>
              <input
                id="audit-before"
                type="date"
                value={beforeDate}
                onChange={(e) => setBeforeDate(e.target.value)}
                className="w-full h-9 px-3 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--dash-border)]">
              <button
                type="button"
                onClick={() => setClearModalOpen(false)}
                className="px-4 py-2 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] text-xs font-medium text-[var(--dash-text)]"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={clearing}
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--dash-radius-control)] bg-[var(--dash-danger)] text-white text-xs font-semibold disabled:opacity-50"
              >
                {clearing && <Loader2 size={13} className="animate-spin" />}
                Depurar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

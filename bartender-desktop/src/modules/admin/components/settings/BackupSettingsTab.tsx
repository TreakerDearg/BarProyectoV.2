import { useState } from "react";
import { Database, Download, Loader2, Upload, X, AlertTriangle } from "lucide-react";
import {
  downloadDatabaseBackup,
  restoreDatabaseBackup,
  type BackupStats,
} from "../../services/backupService";
import { extractApiErrorMessage } from "../../../../utils/apiError";

interface BackupSettingsTabProps {
  stats: BackupStats | null;
  onRefresh: () => Promise<void>;
  onNotify: (type: "success" | "error", message: string) => void;
}

const COLLECTION_OPTIONS: Array<{ key: keyof BackupStats["breakdown"]; label: string }> = [
  { key: "config", label: "Configuración" },
  { key: "menus", label: "Menús" },
  { key: "products", label: "Productos" },
  { key: "recipes", label: "Recetas" },
  { key: "inventory", label: "Insumos" },
  { key: "rewards", label: "Premios" },
  { key: "tables", label: "Mesas" },
  { key: "discounts", label: "Descuentos" },
  { key: "promotions", label: "Promociones" },
];

export default function BackupSettingsTab({
  stats,
  onRefresh,
  onNotify,
}: BackupSettingsTabProps) {
  const [downloading, setDownloading] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [pendingJson, setPendingJson] = useState<Record<string, unknown> | null>(null);
  const [selectedCollections, setSelectedCollections] = useState<string[]>(
    COLLECTION_OPTIONS.map((c) => c.key)
  );
  const [lastRestored, setLastRestored] = useState<Record<string, number> | null>(null);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadDatabaseBackup();
      onNotify("success", "Respaldo JSON descargado correctamente.");
      await onRefresh();
    } catch (err) {
      onNotify("error", extractApiErrorMessage(err, "No se pudo descargar el respaldo."));
    } finally {
      setDownloading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const parsed = JSON.parse(String(evt.target?.result || ""));
        if (!parsed || typeof parsed !== "object" || !("data" in parsed)) {
          onNotify("error", "El archivo no tiene el formato de respaldo válido.");
          return;
        }
        setPendingJson(parsed as Record<string, unknown>);
      } catch {
        onNotify("error", "No se pudo leer el archivo JSON seleccionado.");
      }
    };
    reader.readAsText(file);
  };

  const handleConfirmRestore = async () => {
    if (!pendingJson || selectedCollections.length === 0) return;
    setRestoring(true);
    try {
      const counts = await restoreDatabaseBackup(pendingJson, selectedCollections);
      setLastRestored(counts);
      setPendingJson(null);
      await onRefresh();
      const total = Object.values(counts || {}).reduce((a, b) => a + Number(b || 0), 0);
      onNotify("success", `Restauración completada: ${total} registro(s) procesado(s).`);
    } catch (err) {
      onNotify("error", extractApiErrorMessage(err, "Error al restaurar el respaldo."));
    } finally {
      setRestoring(false);
    }
  };

  const toggleCollection = (key: string) => {
    setSelectedCollections((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  return (
    <div className="space-y-4">
      <section className="rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border)] p-5 space-y-4 shadow-[var(--dash-shadow-card)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--dash-border)] pb-3">
          <div className="flex items-center gap-2.5">
            <Database size={17} className="text-[var(--dash-success-text)]" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-[var(--dash-text)]">Respaldo y restauración</h2>
              <p className="text-xs text-[var(--dash-text-muted)]">
                Exporta o restaura las 9 colecciones operativas en formato JSON.
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-xs font-semibold text-[var(--dash-success-text)] tabular-nums">
            {stats?.totalRecords ?? 0} registros totales
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9 gap-2.5">
          {COLLECTION_OPTIONS.map(({ key, label }) => (
            <div
              key={key}
              className="rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-3 text-center"
            >
              <p className="text-base font-bold text-[var(--dash-text)] tabular-nums">
                {stats?.breakdown?.[key] ?? 0}
              </p>
              <p className="text-[11px] text-[var(--dash-text-muted)] mt-0.5 truncate">{label}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownload}
            className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-2 px-5 rounded-[var(--dash-radius-control)] bg-[var(--dash-success)] text-[#09090B] text-xs font-semibold hover:brightness-105 disabled:opacity-50"
          >
            {downloading ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
            Descargar respaldo completo (.json)
          </button>

          <label className="flex-1 min-h-[42px] inline-flex items-center justify-center gap-2 px-5 rounded-[var(--dash-radius-control)] border border-[var(--dash-border-strong)] bg-[var(--dash-surface-elevated)] text-[var(--dash-text)] text-xs font-semibold hover:border-[var(--dash-gold-border)] cursor-pointer">
            <Upload size={15} />
            Cargar archivo para restaurar (.json)
            <input type="file" accept=".json" onChange={handleFileChange} className="hidden" />
          </label>
        </div>

        {lastRestored && (
          <div className="rounded-[var(--dash-radius-control)] border border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] p-3 text-xs text-[var(--dash-success-text)]">
            <p className="font-semibold mb-1">Resumen de la última restauración</p>
            <p className="text-[var(--dash-text-secondary)]">
              {Object.entries(lastRestored)
                .filter(([, count]) => count > 0)
                .map(([k, count]) => `${k}: ${count}`)
                .join(" · ") || "Sin registros nuevos."}
            </p>
          </div>
        )}
      </section>

      {/* Restore confirmation modal */}
      {pendingJson && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
        >
          <div className="w-full max-w-lg rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border-strong)] shadow-[var(--dash-shadow-popover)] p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 text-[var(--dash-warning-text)]">
                <AlertTriangle size={18} aria-hidden="true" />
                <h3 className="text-sm font-bold text-[var(--dash-text)]">Confirmar restauración</h3>
              </div>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setPendingJson(null)}
                className="p-1 rounded text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
              >
                <X size={16} />
              </button>
            </div>

            <p className="text-xs text-[var(--dash-text-secondary)]">
              Selecciona qué colecciones deseas actualizar o insertar desde el archivo cargado:
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {COLLECTION_OPTIONS.map(({ key, label }) => {
                const checked = selectedCollections.includes(key);
                return (
                  <label
                    key={key}
                    className={`flex items-center gap-2 px-3 py-2 rounded-[var(--dash-radius-control)] border text-xs cursor-pointer ${
                      checked
                        ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                        : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCollection(key)}
                      className="accent-[#F0B429]"
                    />
                    <span>{label}</span>
                  </label>
                );
              })}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--dash-border)]">
              <button
                type="button"
                onClick={() => setPendingJson(null)}
                className="px-4 py-2 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] text-xs font-medium text-[var(--dash-text)]"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={restoring || selectedCollections.length === 0}
                onClick={handleConfirmRestore}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--dash-radius-control)] bg-[var(--dash-gold)] text-[#09090B] text-xs font-semibold disabled:opacity-50"
              >
                {restoring && <Loader2 size={13} className="animate-spin" />}
                Restaurar seleccionadas
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

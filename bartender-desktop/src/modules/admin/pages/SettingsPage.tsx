import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Bell,
  Building2,
  CheckCircle2,
  Database,
  Loader2,
  Shield,
  Sliders,
} from "lucide-react";
import {
  getSystemConfig,
  updateSystemConfig,
  type SystemConfig,
} from "../services/configService";
import { getBackupStats, type BackupStats } from "../services/backupService";
import { exportAuditLogs, getAuditLogs } from "../services/auditService";
import type { AuditLog } from "../../../components/shared/AuditLogSystem";
import { useConfigStore } from "../../../store/configStore";
import { extractApiErrorMessage } from "../../../utils/apiError";
import GeneralSettingsTab from "../components/settings/GeneralSettingsTab";
import OperationsSettingsTab from "../components/settings/OperationsSettingsTab";
import NotificationsAlertsTab from "../components/settings/NotificationsAlertsTab";
import BackupSettingsTab from "../components/settings/BackupSettingsTab";
import AuditSettingsTab from "../components/settings/AuditSettingsTab";

type SettingsTab = "general" | "operations" | "notifications" | "backup" | "audit";

const TABS: Array<{ id: SettingsTab; label: string; icon: typeof Building2 }> = [
  { id: "general", label: "General y local", icon: Building2 },
  { id: "operations", label: "Operación y TPV", icon: Sliders },
  { id: "notifications", label: "Notificaciones y alertas", icon: Bell },
  { id: "backup", label: "Respaldos y datos", icon: Database },
  { id: "audit", label: "Auditoría en vivo", icon: Shield },
];

export default function SettingsPage() {
  const setGlobalConfig = useConfigStore((s) => s.setConfig);

  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);
  const [config, setConfig] = useState<SystemConfig | null>(null);

  const [backupStats, setBackupStats] = useState<BackupStats | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loadingAudit, setLoadingAudit] = useState(false);

  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const notify = useCallback((type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const loadConfig = useCallback(async () => {
    setLoadingConfig(true);
    try {
      const data = await getSystemConfig();
      setConfig(data);
      setGlobalConfig(data);
    } catch (err) {
      notify("error", extractApiErrorMessage(err, "No se pudo cargar la configuración."));
    } finally {
      setLoadingConfig(false);
    }
  }, [notify, setGlobalConfig]);

  const loadBackupStats = useCallback(async () => {
    try {
      const stats = await getBackupStats();
      setBackupStats(stats);
    } catch {
      // keep previous stats
    }
  }, []);

  const loadAuditLogs = useCallback(async () => {
    setLoadingAudit(true);
    try {
      const res = await getAuditLogs({ limit: 80 });
      setAuditLogs(res.logs);
    } catch (err) {
      notify("error", extractApiErrorMessage(err, "No se pudieron cargar los registros."));
    } finally {
      setLoadingAudit(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadConfig();
    void loadBackupStats();
  }, [loadConfig, loadBackupStats]);

  useEffect(() => {
    if (activeTab === "audit") void loadAuditLogs();
    if (activeTab === "backup") void loadBackupStats();
  }, [activeTab, loadAuditLogs, loadBackupStats]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config) return;
    setSavingConfig(true);
    try {
      const updated = await updateSystemConfig(config);
      setConfig(updated);
      setGlobalConfig(updated);
      notify("success", "Configuración guardada y sincronizada en el sistema.");
    } catch (err) {
      notify("error", extractApiErrorMessage(err, "No se pudo guardar la configuración."));
    } finally {
      setSavingConfig(false);
    }
  };

  const handleExportAudit = async () => {
    try {
      await exportAuditLogs();
      notify("success", "Reporte de auditoría exportado a Excel.");
    } catch (err) {
      notify("error", extractApiErrorMessage(err, "Error al exportar auditoría."));
    }
  };

  return (
    <div className="w-full space-y-4 pb-6">
      <header className="w-full rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border)] px-4 sm:px-5 py-3.5 flex flex-col xl:flex-row xl:items-center justify-between gap-3 shadow-[var(--dash-shadow-card)]">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-bold text-[var(--dash-text)] tracking-tight">
            Configuración y notificaciones
          </h1>
          <p className="text-xs text-[var(--dash-text-muted)] mt-0.5">
            Identidad del establecimiento, parámetros de TPV, alertas reales, respaldos y auditoría.
          </p>
        </div>

        <nav
          aria-label="Secciones de configuración"
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-[var(--dash-radius-control)] border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)]"
        >
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-current={active ? "page" : undefined}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] text-xs font-medium whitespace-nowrap transition-colors ${active
                    ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                    : "text-[var(--dash-text-muted)] hover:text-[var(--dash-text)] border border-transparent"
                  }`}
              >
                <Icon size={14} aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {toast && (
        <div
          role={toast.type === "error" ? "alert" : "status"}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-[var(--dash-radius-control)] border text-xs font-medium ${toast.type === "success"
              ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
              : "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]"
            }`}
        >
          {toast.type === "success" ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
          <span>{toast.message}</span>
        </div>
      )}

      {loadingConfig && !config && (activeTab === "general" || activeTab === "operations") ? (
        <div className="rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border)] py-20 flex flex-col items-center justify-center gap-2">
          <Loader2 size={24} className="animate-spin text-[var(--dash-gold)]" />
          <p className="text-xs text-[var(--dash-text-muted)]">Cargando configuración...</p>
        </div>
      ) : (
        <>
          {activeTab === "general" && config && (
            <GeneralSettingsTab
              config={config}
              saving={savingConfig}
              onChange={setConfig}
              onSave={handleSaveConfig}
            />
          )}

          {activeTab === "operations" && config && (
            <OperationsSettingsTab
              config={config}
              saving={savingConfig}
              onChange={setConfig}
              onSave={handleSaveConfig}
            />
          )}

          {activeTab === "notifications" && (
            <NotificationsAlertsTab
              config={config}
              savingConfig={savingConfig}
              onConfigChange={setConfig}
              onSaveConfig={handleSaveConfig}
              onNotify={notify}
            />
          )}

          {activeTab === "backup" && (
            <BackupSettingsTab
              stats={backupStats}
              onRefresh={loadBackupStats}
              onNotify={notify}
            />
          )}

          {activeTab === "audit" && (
            <AuditSettingsTab
              logs={auditLogs}
              loading={loadingAudit}
              onRefresh={loadAuditLogs}
              onExport={handleExportAudit}
              onNotify={notify}
            />
          )}
        </>
      )}
    </div>
  );
}

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { getSystemConfig, updateSystemConfig, type SystemConfig } from "../services/configService";
import { useConfigStore } from "../../../store/configStore";
import { extractApiErrorMessage } from "../../../utils/apiError";
import NotificationsAlertsTab from "../components/settings/NotificationsAlertsTab";

export default function AlertsConfigurationPage() {
  const setGlobalConfig = useConfigStore((s) => s.setConfig);
  const [config, setConfig] = useState<SystemConfig | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const notify = useCallback((type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  }, []);

  useEffect(() => {
    void getSystemConfig()
      .then((c) => {
        setConfig(c);
        setGlobalConfig(c);
      })
      .catch(() => {});
  }, [setGlobalConfig]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!config) return;
    setSaving(true);
    try {
      const updated = await updateSystemConfig(config);
      setConfig(updated);
      setGlobalConfig(updated);
      notify("success", "Preferencias de canales guardadas.");
    } catch (err) {
      notify("error", extractApiErrorMessage(err, "No se pudieron guardar."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full space-y-4 pb-6">
      <header className="rounded-[var(--dash-radius-panel)] bg-[var(--dash-surface)] border border-[var(--dash-border)] px-4 sm:px-5 py-3.5 shadow-[var(--dash-shadow-card)]">
        <h1 className="text-lg font-bold text-[var(--dash-text)]">Notificaciones y alertas</h1>
        <p className="text-xs text-[var(--dash-text-muted)] mt-0.5">
          Reglas automáticas evaluadas contra métricas reales y canales de entrega.
        </p>
      </header>

      {toast && (
        <div
          role={toast.type === "error" ? "alert" : "status"}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-[var(--dash-radius-control)] border text-xs font-medium ${
            toast.type === "success"
              ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
              : "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]"
          }`}
        >
          {toast.type === "success" ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}
          <span>{toast.message}</span>
        </div>
      )}

      <NotificationsAlertsTab
        config={config}
        savingConfig={saving}
        onConfigChange={setConfig}
        onSaveConfig={handleSave}
        onNotify={notify}
      />
    </div>
  );
}

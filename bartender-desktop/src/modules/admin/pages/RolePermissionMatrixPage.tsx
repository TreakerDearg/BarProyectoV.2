import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Save,
  ShieldAlert,
} from "lucide-react";
import StaffSubNav from "../components/staff/StaffSubNav";
import {
  ALL_PERMISSION_KEYS,
  DEFAULT_ROLE_PERMISSIONS,
  PERMISSION_GROUPS,
  type SystemRole,
} from "../constants/permissionDefinitions";
import { updateRolePermissions } from "../services/userService";

const ROLE_TABS: { id: SystemRole; label: string }[] = [
  { id: "admin", label: "Administrador" },
  { id: "bartender", label: "Bartender" },
  { id: "waiter", label: "Mozo / Salón" },
  { id: "kitchen", label: "Cocina" },
  { id: "cashier", label: "Caja" },
];

export default function RolePermissionMatrixPage() {
  const [selectedRole, setSelectedRole] = useState<SystemRole>("bartender");
  const [matrix, setMatrix] = useState<Record<SystemRole, Record<string, boolean>>>(
    () => ({
      admin: { ...DEFAULT_ROLE_PERMISSIONS.admin },
      bartender: { ...DEFAULT_ROLE_PERMISSIONS.bartender },
      waiter: { ...DEFAULT_ROLE_PERMISSIONS.waiter },
      kitchen: { ...DEFAULT_ROLE_PERMISSIONS.kitchen },
      cashier: { ...DEFAULT_ROLE_PERMISSIONS.cashier },
    })
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const activeMap = matrix[selectedRole];
  const activeCount = ALL_PERMISSION_KEYS.filter((k) => activeMap[k]).length;

  const togglePermission = (key: string) => {
    setMatrix((prev) => ({
      ...prev,
      [selectedRole]: {
        ...prev[selectedRole],
        [key]: !prev[selectedRole][key],
      },
    }));
    setFeedback(null);
  };

  const resetRole = () => {
    setMatrix((prev) => ({
      ...prev,
      [selectedRole]: { ...DEFAULT_ROLE_PERMISSIONS[selectedRole] },
    }));
    setFeedback(null);
  };

  const handleSave = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      await updateRolePermissions(selectedRole, activeMap);
      setFeedback({
        type: "success",
        text: `Permisos actualizados para el rol ${ROLE_TABS.find((r) => r.id === selectedRole)?.label || selectedRole
          }.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text:
          err instanceof Error
            ? err.message
            : "No se pudieron guardar los permisos.",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 lg:p-6 max-w-[1600px] mx-auto space-y-4">
      <StaffSubNav />

      {/* Header */}
      <div className="dash-panel p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-[var(--dash-text)]">
            Roles y permisos
          </h1>
          <p className="text-xs text-[var(--dash-text-muted)] mt-0.5">
            Matriz real sincronizada con IdentityPermissions del servidor (`modulo:accion`).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={resetRole}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
          >
            <RotateCcw size={13} />
            Restablecer rol
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90 disabled:opacity-60"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            Guardar cambios
          </button>
        </div>
      </div>

      {/* Selector de rol */}
      <div className="dash-panel p-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {ROLE_TABS.map((r) => {
            const active = selectedRole === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setSelectedRole(r.id);
                  setFeedback(null);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors ${active
                    ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                    : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                  }`}
              >
                {r.label}
              </button>
            );
          })}
        </div>

        <span className="text-xs text-[var(--dash-text-muted)] dash-tabular">
          Permisos activos:{" "}
          <strong className="text-[var(--dash-text)]">
            {activeCount} / {ALL_PERMISSION_KEYS.length}
          </strong>
        </span>
      </div>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-medium ${feedback.type === "success"
              ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
              : "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]"
            }`}
        >
          {feedback.type === "success" ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
          {feedback.text}
        </div>
      )}

      {/* Grupos de permisos */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {PERMISSION_GROUPS.map((group) => {
          const groupEnabled = group.permissions.filter((p) => activeMap[p.key]).length;
          return (
            <section key={group.id} className="dash-panel p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--dash-border)]">
                <h2 className="text-xs font-semibold text-[var(--dash-text)]">
                  {group.title}
                </h2>
                <span className="text-[11px] text-[var(--dash-text-muted)] dash-tabular">
                  {groupEnabled}/{group.permissions.length}
                </span>
              </div>

              <div className="space-y-2">
                {group.permissions.map((perm) => {
                  const enabled = Boolean(activeMap[perm.key]);
                  return (
                    <div
                      key={perm.key}
                      className="rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-medium text-[var(--dash-text)]">
                            {perm.label}
                          </span>
                          {perm.isDanger && (
                            <ShieldAlert
                              size={12}
                              className="text-[var(--dash-danger-text)] shrink-0"
                              aria-label="Permiso sensible"
                            />
                          )}
                        </div>
                        <p className="text-[11px] text-[var(--dash-text-muted)] mt-0.5 leading-snug">
                          {perm.description}
                        </p>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        aria-label={perm.label}
                        onClick={() => togglePermission(perm.key)}
                        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${enabled
                            ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold)]"
                            : "border-[var(--dash-border)] bg-[var(--dash-surface)]"
                          }`}
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform ${enabled ? "translate-x-[18px]" : "translate-x-[2px]"
                            }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

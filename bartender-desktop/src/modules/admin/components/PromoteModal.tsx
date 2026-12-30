import { useState } from "react";
import { AlertCircle, Loader2, UserCheck, X } from "lucide-react";
import { promoteToEmployee } from "../services/userService";
import { extractApiErrorMessage } from "../../../utils/apiError";
import type { Role, Shift, User } from "../types/user";

interface PromoteModalProps {
  user: User;
  onClose: () => void;
  onSuccess: (updated: User) => void;
}

const ROLE_LIST: { value: Role; label: string; description: string }[] = [
  { value: "bartender", label: "Bartender", description: "Prepara y sirve bebidas en barra" },
  { value: "waiter", label: "Mozo / Salón", description: "Atiende mesas y toma pedidos" },
  { value: "cashier", label: "Caja", description: "Procesa cobros y cierres" },
  { value: "kitchen", label: "Cocina", description: "Prepara platos y coordina despacho" },
  { value: "admin", label: "Administrador", description: "Acceso completo al sistema" },
  { value: "client", label: "Cliente", description: "Quitar permisos de personal" },
];

export default function PromoteModal({ user, onClose, onSuccess }: PromoteModalProps) {
  const [role, setRole] = useState<Role>(user.role === "client" ? "bartender" : user.role);
  const [shift, setShift] = useState<Shift>(user.shift || "night");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const updated = await promoteToEmployee(
        user._id,
        role,
        role === "client" ? undefined : shift
      );
      onSuccess(updated);
    } catch (err) {
      setError(extractApiErrorMessage(err, "No se pudo cambiar el rol."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[1px]">
      <form
        onSubmit={handleSubmit}
        className="dash-panel w-full max-w-md overflow-hidden shadow-2xl"
      >
        <div className="p-4 border-b border-[var(--dash-border)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserCheck size={16} className="text-[var(--dash-gold-text)]" />
            <h2 className="text-sm font-semibold text-[var(--dash-text)]">
              Asignar rol: {user.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 rounded-lg border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)]"
          >
            <X size={15} />
          </button>
        </div>

        <div className="p-4 space-y-3 text-xs">
          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 px-3 py-2 rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]"
            >
              <AlertCircle size={13} />
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-1.5">
            {ROLE_LIST.map((r) => (
              <button
                key={r.value}
                type="button"
                onClick={() => setRole(r.value)}
                className={`p-2.5 rounded-xl border text-left transition-colors ${
                  role === r.value
                    ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                    : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)]"
                }`}
              >
                <p className="font-semibold">{r.label}</p>
                <p className="text-[11px] opacity-80">{r.description}</p>
              </button>
            ))}
          </div>

          {role !== "client" && (
            <div>
              <label className="text-[11px] text-[var(--dash-text-muted)] block mb-1">
                Turno asignado
              </label>
              <select
                value={shift}
                onChange={(e) => setShift(e.target.value as Shift)}
                className="w-full h-9 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text)]"
              >
                <option value="morning">Mañana</option>
                <option value="afternoon">Tarde</option>
                <option value="night">Noche</option>
                <option value="event">Evento</option>
              </select>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-[var(--dash-border)] flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)]"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] disabled:opacity-60"
          >
            {saving && <Loader2 size={13} className="animate-spin" />}
            Guardar rol
          </button>
        </div>
      </form>
    </div>
  );
}

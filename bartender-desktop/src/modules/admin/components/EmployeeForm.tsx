import { useState } from "react";
import { AlertCircle, Eye, EyeOff, Loader2, UserPlus, X } from "lucide-react";

type StaffRole = "admin" | "bartender" | "waiter" | "cashier" | "kitchen";

interface EmployeeFormPayload {
  name: string;
  email: string;
  password: string;
  role: StaffRole;
}

const ROLE_OPTIONS: { value: StaffRole; label: string }[] = [
  { value: "bartender", label: "Bartender" },
  { value: "waiter", label: "Mozo / Salón" },
  { value: "kitchen", label: "Cocina" },
  { value: "cashier", label: "Caja" },
  { value: "admin", label: "Administrador" },
];

export default function EmployeeForm({
  onSave,
  onClose,
  loading = false,
}: {
  onSave: (data: EmployeeFormPayload) => void;
  onClose: () => void;
  loading?: boolean;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState<StaffRole>("bartender");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!name.trim() || !email.trim()) {
      setError("Completa nombre y email.");
      return;
    }
    if (password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    onSave({
      name: name.trim(),
      email: email.trim(),
      password,
      role,
    });
  };

  const inputCls =
    "w-full h-9 px-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-xs text-[var(--dash-text)] focus:outline-none focus:border-[var(--dash-gold-border)]";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[1px]">
      <form
        onSubmit={handleSubmit}
        className="dash-panel w-full max-w-md overflow-hidden shadow-2xl"
      >
        <div className="p-4 border-b border-[var(--dash-border)] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="h-8 w-8 rounded-lg border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] flex items-center justify-center">
              <UserPlus size={15} />
            </span>
            <h2 className="text-sm font-semibold text-[var(--dash-text)]">
              Nuevo colaborador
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

          <div>
            <label className="text-[11px] text-[var(--dash-text-secondary)] block mb-1">
              Nombre completo *
            </label>
            <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
          </div>

          <div>
            <label className="text-[11px] text-[var(--dash-text-secondary)] block mb-1">
              Email de acceso *
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputCls}
            />
          </div>

          <div>
            <label className="text-[11px] text-[var(--dash-text-secondary)] block mb-1">
              Rol operativo
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as StaffRole)}
              className={inputCls}
            >
              {ROLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-[var(--dash-text-secondary)] block mb-1">
                Contraseña / PIN *
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${inputCls} pr-8`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label="Mostrar contraseña"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)]"
                >
                  {showPassword ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
              </div>
            </div>
            <div>
              <label className="text-[11px] text-[var(--dash-text-secondary)] block mb-1">
                Confirmar *
              </label>
              <input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={inputCls}
              />
            </div>
          </div>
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
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] disabled:opacity-60"
          >
            {loading && <Loader2 size={13} className="animate-spin" />}
            Crear colaborador
          </button>
        </div>
      </form>
    </div>
  );
}

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Clock,
  RefreshCw,
  Search,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useAuthStore } from "../../../store/authStore";
import EmployeeCard from "../components/EmployeeCard";
import EmployeeDetailDrawer from "../components/EmployeeDetailDrawer";
import EmployeeForm from "../components/EmployeeForm";
import PromoteModal from "../components/PromoteModal";
import StaffSubNav from "../components/staff/StaffSubNav";
import {
  activateUser,
  createEmployee,
  deactivateUser,
  getClients,
  getEmployees,
  updateUser,
} from "../services/userService";
import { recordCheckIn, recordCheckOut } from "../services/attendanceService";
import { getShiftSchedules, getSpecialEvents } from "../services/trackingService";
import type { User as UserType } from "../types/user";
import type { ShiftSchedule, SpecialEvent } from "../types/tracking";
import { computeStaffStats, formatHours, getCurrentWeekDateMap } from "../utils/staffHelpers";
import { extractApiErrorMessage } from "../../../utils/apiError";

export default function EmployeesPage() {
  const currentUser = useAuthStore((s) => s.user);
  const isAdmin = currentUser?.role === "admin";

  const [employees, setEmployees] = useState<UserType[]>([]);
  const [shiftSchedules, setShiftSchedules] = useState<ShiftSchedule[]>([]);
  const [specialEvents, setSpecialEvents] = useState<SpecialEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [onlyOnShift, setOnlyOnShift] = useState(false);

  const [selectedUser, setSelectedUser] = useState<UserType | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);

  const [promoteCandidate, setPromoteCandidate] = useState<UserType | null>(null);
  const [clientsList, setClientsList] = useState<UserType[]>([]);
  const [showClientModal, setShowClientModal] = useState(false);
  const [clientsLoading, setClientsLoading] = useState(false);

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const weekDates = getCurrentWeekDateMap();
      const [empRes, schRes, evRes] = await Promise.allSettled([
        getEmployees(),
        getShiftSchedules(),
        getSpecialEvents({
          startDate: weekDates.monday,
          endDate: weekDates.sunday,
          isActive: true,
        }),
      ]);
      if (empRes.status === "fulfilled") {
        setEmployees(Array.isArray(empRes.value) ? empRes.value : []);
        setError(null);
      } else {
        setError(extractApiErrorMessage(empRes.reason, "No se pudieron cargar los colaboradores."));
      }
      if (schRes.status === "fulfilled") {
        setShiftSchedules(Array.isArray(schRes.value) ? schRes.value : []);
      }
      if (evRes.status === "fulfilled") {
        setSpecialEvents(Array.isArray(evRes.value) ? evRes.value : []);
      }
    } catch {
      setError("No se pudieron cargar los colaboradores.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEmployees();
  }, [loadEmployees]);

  const stats = useMemo(() => computeStaffStats(employees), [employees]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((emp) => {
      if (roleFilter !== "all" && emp.role !== roleFilter) return false;
      if (onlyOnShift && emp.attendance?.currentStatus !== "checked-in") return false;
      if (!q) return true;
      return (
        emp.name.toLowerCase().includes(q) ||
        emp.email.toLowerCase().includes(q) ||
        (emp.phone || "").toLowerCase().includes(q) ||
        (emp.station || "").toLowerCase().includes(q)
      );
    });
  }, [employees, search, roleFilter, onlyOnShift]);

  const handleSaveDrawer = async (userId: string, updates: Partial<UserType>) => {
    await updateUser(userId, updates);
    await loadEmployees();
  };

  const handleCreate = async (payload: {
    name: string;
    email: string;
    password: string;
    role: "admin" | "bartender" | "waiter" | "cashier" | "kitchen";
  }) => {
    setCreateLoading(true);
    try {
      await createEmployee(payload);
      setCreateOpen(false);
      await loadEmployees();
    } catch (err) {
      setError(extractApiErrorMessage(err, "No se pudo crear el colaborador."));
    } finally {
      setCreateLoading(false);
    }
  };

  const handleToggleStatus = async (user: UserType) => {
    try {
      if (user.isActive !== false) {
        await deactivateUser(user._id);
      } else {
        await activateUser(user._id);
      }
      await loadEmployees();
    } catch {
      setError("No se pudo actualizar el estado de la cuenta.");
    }
  };

  const handleQuickCheckIn = async (user: UserType) => {
    try {
      await recordCheckIn({
        targetUserId: user._id,
        shift: user.shift || "night",
        station: user.station,
      });
      await loadEmployees();
    } catch (err) {
      setError(extractApiErrorMessage(err, "No se pudo registrar entrada."));
    }
  };

  const handleQuickCheckOut = async (user: UserType) => {
    try {
      await recordCheckOut({ targetUserId: user._id });
      await loadEmployees();
    } catch (err) {
      setError(extractApiErrorMessage(err, "No se pudo registrar salida."));
    }
  };

  const openPromoteClients = async () => {
    setClientsLoading(true);
    try {
      const list = await getClients();
      setClientsList(Array.isArray(list) ? list : []);
      setShowClientModal(true);
    } finally {
      setClientsLoading(false);
    }
  };

  return (
    <div className="w-full space-y-4 pb-6">
      <StaffSubNav />

      {/* Header */}
      <div className="dash-panel p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-[var(--dash-text)]">
            Directorio de personal
          </h1>
          <p className="text-xs text-[var(--dash-text-muted)] dash-tabular mt-0.5">
            {stats.active} activos de {stats.total} colaboradores registrados
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadEmployees()}
            disabled={loading}
            aria-label="Actualizar personal"
            className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)]"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          </button>

          {isAdmin && (
            <>
              <button
                type="button"
                onClick={openPromoteClients}
                disabled={clientsLoading}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-medium border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)] hover:text-[var(--dash-text)]"
              >
                <ShieldCheck size={14} />
                Promover cliente
              </button>

              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl text-xs font-semibold bg-[var(--dash-gold)] text-[#09090b] hover:opacity-90"
              >
                <UserPlus size={14} />
                Nuevo colaborador
              </button>
            </>
          )}
        </div>
      </div>

      {/* KPIs reales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {[
          {
            label: "Total colaboradores",
            value: String(stats.total),
            detail: `${stats.active} cuentas activas`,
            icon: Users,
            tone: "text-[var(--dash-text)]",
          },
          {
            label: "En turno ahora",
            value: String(stats.onShift),
            detail: stats.onBreak > 0 ? `${stats.onBreak} en descanso` : "Fichaje en tiempo real",
            icon: Clock,
            tone:
              stats.onShift > 0
                ? "text-[var(--dash-success-text)]"
                : "text-[var(--dash-text-muted)]",
          },
          {
            label: "Horas registradas del mes",
            value: formatHours(stats.monthHours),
            detail: stats.monthHours > 0 ? "Suma real de fichajes" : "Sin fichajes este mes",
            icon: Clock,
            tone: "text-[var(--dash-gold-text)]",
          },
          {
            label: "Roles operativos",
            value: String(stats.rolesCount),
            detail: `${stats.byRole.bartender || 0} barra · ${stats.byRole.waiter || 0} salón · ${stats.byRole.kitchen || 0} cocina`,
            icon: ShieldCheck,
            tone: "text-[var(--dash-accent-text)]",
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="dash-panel p-4 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-xs font-medium text-[var(--dash-text-muted)]">
                  {kpi.label}
                </p>
                <p className={`mt-1 text-2xl font-bold dash-tabular ${kpi.tone}`}>
                  {kpi.value}
                </p>
                <p className="text-[11px] text-[var(--dash-text-muted)] mt-0.5 truncate">
                  {kpi.detail}
                </p>
              </div>
              <span className="h-10 w-10 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] flex items-center justify-center shrink-0">
                <Icon size={18} />
              </span>
            </div>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-xs font-medium text-[var(--dash-danger-text)]"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle size={14} />
            {error}
          </span>
          <button type="button" onClick={() => setError(null)} aria-label="Cerrar error">
            <X size={13} />
          </button>
        </div>
      )}

      {/* Buscador y filtros */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:w-72">
          <Search
            size={14}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)]"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, email o estación..."
            className="w-full h-9 pl-8 pr-7 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface)] text-xs text-[var(--dash-text)] placeholder:text-[var(--dash-text-muted)] focus:outline-none focus:border-[var(--dash-gold-border)]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Limpiar búsqueda"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--dash-text-muted)]"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: "all", label: `Todos (${stats.total})` },
            { id: "bartender", label: `Barra (${stats.byRole.bartender || 0})` },
            { id: "waiter", label: `Salón (${stats.byRole.waiter || 0})` },
            { id: "kitchen", label: `Cocina (${stats.byRole.kitchen || 0})` },
            { id: "cashier", label: `Caja (${stats.byRole.cashier || 0})` },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setRoleFilter(f.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${roleFilter === f.id
                ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                : "border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                }`}
            >
              {f.label}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setOnlyOnShift((v) => !v)}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${onlyOnShift
              ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
              : "border-[var(--dash-border)] bg-[var(--dash-surface)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
              }`}
          >
            En turno ({stats.onShift})
          </button>
        </div>
      </div>

      {/* Grilla de colaboradores */}
      {loading && employees.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="dash-panel h-60 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
          {filtered.map((emp) => (
            <EmployeeCard
              key={emp._id}
              user={emp}
              shiftSchedules={shiftSchedules}
              specialEvents={specialEvents}
              onInspect={(u) => {
                setSelectedUser(u);
                setDrawerOpen(true);
              }}
              onToggleStatus={handleToggleStatus}
              onQuickCheckIn={isAdmin ? handleQuickCheckIn : undefined}
              onQuickCheckOut={isAdmin ? handleQuickCheckOut : undefined}
            />
          ))}

          {isAdmin && (
            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="min-h-[220px] rounded-2xl border border-dashed border-[var(--dash-border)] bg-[var(--dash-surface)]/50 hover:border-[var(--dash-gold-border)] hover:bg-[var(--dash-gold-tint)]/30 flex flex-col items-center justify-center gap-2 p-6 text-center transition-colors"
            >
              <span className="h-11 w-11 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-gold-text)] flex items-center justify-center">
                <UserPlus size={20} />
              </span>
              <span className="text-sm font-semibold text-[var(--dash-text)]">
                Incorporar colaborador
              </span>
              <span className="text-xs text-[var(--dash-text-muted)]">
                Asigna rol, estación y disponibilidad semanal
              </span>
            </button>
          )}
        </div>
      )}

      <EmployeeDetailDrawer
        user={selectedUser}
        isOpen={drawerOpen}
        shiftSchedules={shiftSchedules}
        onClose={() => {
          setDrawerOpen(false);
          setSelectedUser(null);
        }}
        onSave={handleSaveDrawer}
        onQuickCheckIn={
          isAdmin
            ? async (user) => {
              await recordCheckIn({
                targetUserId: user._id,
                shift: user.shift || "night",
                station: user.station,
              });
              await loadEmployees();
            }
            : undefined
        }
        onQuickCheckOut={
          isAdmin
            ? async (user) => {
              await recordCheckOut({ targetUserId: user._id });
              await loadEmployees();
            }
            : undefined
        }
      />

      {createOpen && (
        <EmployeeForm
          loading={createLoading}
          onSave={handleCreate}
          onClose={() => setCreateOpen(false)}
        />
      )}

      {showClientModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-[1px]">
          <div className="dash-panel w-full max-w-md max-h-[80vh] flex flex-col overflow-hidden">
            <div className="p-4 border-b border-[var(--dash-border)] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[var(--dash-text)]">
                Promover cliente a personal
              </h2>
              <button
                type="button"
                aria-label="Cerrar"
                onClick={() => setShowClientModal(false)}
                className="p-1.5 rounded-lg border border-[var(--dash-border)] text-[var(--dash-text-muted)]"
              >
                <X size={15} />
              </button>
            </div>
            <div className="p-4 overflow-y-auto space-y-2">
              {clientsList.length === 0 ? (
                <p className="text-xs text-[var(--dash-text-muted)] text-center py-6">
                  No hay cuentas de cliente disponibles para promover.
                </p>
              ) : (
                clientsList.map((client) => (
                  <div
                    key={client._id}
                    className="p-3 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[var(--dash-text)] truncate">
                        {client.name}
                      </p>
                      <p className="text-[11px] text-[var(--dash-text-muted)] truncate">
                        {client.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowClientModal(false);
                        setPromoteCandidate(client);
                      }}
                      className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] shrink-0"
                    >
                      Asignar rol
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {promoteCandidate && (
        <PromoteModal
          user={promoteCandidate}
          onClose={() => setPromoteCandidate(null)}
          onSuccess={() => {
            setPromoteCandidate(null);
            void loadEmployees();
          }}
        />
      )}
    </div>
  );
}

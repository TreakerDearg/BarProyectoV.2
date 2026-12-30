import { useCallback, useState } from "react";
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Coins,
  Gift,
  History,
  LayoutGrid,
  Plus,
  RefreshCw,
  Search,
} from "lucide-react";
import { useRewards } from "../hooks/useRewards";
import RewardCard from "../components/RewardCard";
import RewardForm from "../components/RewardForm";
import VoucherValidator from "../components/VoucherValidator";
import RedemptionsHistoryTable from "../components/RedemptionsHistoryTable";
import type { Reward } from "../types/reward";
import { extractApiErrorMessage } from "../../../utils/apiError";

type ActiveTab = "catalog" | "validator" | "history";

export default function RewardsPage() {
  const { rewards, kpis, redemptions, loading, error, actions } = useRewards();

  const [activeTab, setActiveTab] = useState<ActiveTab>("catalog");
  const [showForm, setShowForm] = useState(false);
  const [editReward, setEditReward] = useState<Reward | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const notify = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  }, []);

  const handleEdit = (reward: Reward) => {
    setEditReward(reward);
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditReward(null);
  };

  const handleSave = async (data: Partial<Reward>) => {
    if (editReward) {
      await actions.updateReward(editReward._id, data);
      notify("success", "Recompensa actualizada.");
    } else {
      await actions.createReward(data);
      notify("success", "Recompensa creada.");
    }
    handleCloseForm();
  };

  const handleDelete = async (id: string) => {
    try {
      await actions.deleteReward(id);
      notify("success", "Recompensa eliminada del catálogo.");
    } catch (err) {
      notify("error", extractApiErrorMessage(err, "No se pudo eliminar la recompensa."));
    }
  };

  const handleToggle = async (id: string, currentActive: boolean) => {
    try {
      await actions.toggleActive(id, currentActive);
      notify("success", currentActive ? "Recompensa pausada." : "Recompensa activada.");
    } catch (err) {
      notify("error", extractApiErrorMessage(err, "No se pudo cambiar el estado."));
    }
  };

  const handleCancelVoucher = async (code: string) => {
    try {
      const res = await actions.cancelVoucher(code);
      notify("success", `Cupón #${code} cancelado. Reembolso: ${res.refundedPoints} pts.`);
      return res;
    } catch (err) {
      notify("error", extractApiErrorMessage(err, "No se pudo cancelar el cupón."));
      throw err;
    }
  };

  const filteredRewards = rewards.filter((r) =>
    categoryFilter === "all" ? true : r.category === categoryFilter
  );

  const pendingCount =
    kpis?.pendingCount ?? redemptions.filter((r) => r.status === "pending").length;

  return (
    <div className="w-full space-y-4 pb-6">
      <header className="dash-panel p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-[var(--dash-text)] inline-flex items-center gap-2">
            <Gift size={18} className="text-[var(--dash-gold-text)]" />
            Recompensas y fidelidad móvil
          </h1>
          <p className="text-xs text-[var(--dash-text-muted)] mt-0.5">
            Catálogo de premios canjeables en la app, validación en barra y control de reembolsos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void actions.refreshAll()}
            disabled={loading}
            aria-label="Sincronizar"
            className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-secondary)]"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          </button>

          <button
            type="button"
            onClick={() => {
              setEditReward(null);
              setShowForm(true);
            }}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[var(--dash-gold)] text-[#09090b] text-xs font-semibold hover:opacity-90"
          >
            <Plus size={14} />
            Nueva recompensa
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {[
          {
            label: "Recompensas activas",
            value: kpis?.totalActiveRewards ?? rewards.filter((r) => r.active).length,
            detail: `${rewards.length} en catálogo`,
            icon: Gift,
            tone: "text-[var(--dash-success-text)]",
          },
          {
            label: "Puntos en circulación",
            value: kpis?.totalPointsInCirculation ?? 0,
            detail: "Saldo total de clientes",
            icon: Coins,
            tone: "text-[var(--dash-gold-text)]",
          },
          {
            label: "Canjes pendientes",
            value: pendingCount,
            detail: `${kpis?.totalRedemptionsCount ?? redemptions.length} históricos`,
            icon: Award,
            tone: pendingCount > 0 ? "text-[var(--dash-warning-text)]" : "text-[var(--dash-text)]",
          },
          {
            label: "Entregas en barra",
            value: kpis?.claimedCount ?? 0,
            detail: `${kpis?.cancelledCount ?? 0} cancelados`,
            icon: CheckCircle2,
            tone: "text-[var(--dash-accent-text)]",
          },
        ].map(({ label, value, detail, icon: Icon, tone }) => (
          <div key={label} className="dash-panel p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-[var(--dash-text-muted)]">{label}</p>
              <p className={`mt-1 text-2xl font-bold dash-tabular ${tone}`}>
                {Number(value).toLocaleString("es-AR")}
              </p>
              <p className="text-[11px] text-[var(--dash-text-muted)] mt-0.5">{detail}</p>
            </div>
            <span className="h-10 w-10 rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] flex items-center justify-center shrink-0">
              <Icon size={18} />
            </span>
          </div>
        ))}
      </div>

      {toast && (
        <div
          role={toast.type === "error" ? "alert" : "status"}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-medium ${
            toast.type === "success"
              ? "border-[var(--dash-success-border)] bg-[var(--dash-success-tint)] text-[var(--dash-success-text)]"
              : "border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-[var(--dash-danger-text)]"
          }`}
        >
          {toast.type === "success" ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
          {toast.text}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--dash-danger-border)] bg-[var(--dash-danger-tint)] text-xs text-[var(--dash-danger-text)]"
        >
          <AlertCircle size={14} />
          {error}
        </div>
      )}

      <div
        role="tablist"
        className="inline-flex flex-wrap items-center rounded-xl border border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] p-1 gap-1"
      >
        {(
          [
            { id: "catalog", label: `Catálogo (${rewards.length})`, icon: LayoutGrid },
            { id: "validator", label: "Validador en barra", icon: Search },
            { id: "history", label: `Historial (${redemptions.length})`, icon: History },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            onClick={() => setActiveTab(id)}
            className={`inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-xs font-medium ${
              activeTab === id
                ? "bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)] border border-[var(--dash-gold-border)]"
                : "text-[var(--dash-text-muted)] border border-transparent hover:text-[var(--dash-text)]"
            }`}
          >
            <Icon size={13} />
            {label}
          </button>
        ))}
      </div>

      {activeTab === "catalog" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: "all", label: "Todas" },
              { id: "drink", label: "Bebidas" },
              { id: "food", label: "Cocina" },
              { id: "discount", label: "Descuentos" },
              { id: "experience", label: "Experiencias VIP" },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setCategoryFilter(f.id)}
                className={`h-8 px-3 rounded-full text-xs font-medium border transition-colors ${
                  categoryFilter === f.id
                    ? "border-[var(--dash-gold-border)] bg-[var(--dash-gold-tint)] text-[var(--dash-gold-text)]"
                    : "border-[var(--dash-border)] bg-[var(--dash-surface-subtle)] text-[var(--dash-text-muted)] hover:text-[var(--dash-text)]"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredRewards.length === 0 ? (
            <div className="dash-panel py-14 text-center space-y-2">
              <Gift size={24} className="mx-auto text-[var(--dash-gold-text)] opacity-60" />
              <h3 className="text-sm font-semibold text-[var(--dash-text)]">
                No hay recompensas en esta categoría
              </h3>
              <p className="text-xs text-[var(--dash-text-muted)]">
                Crea opciones de canje para incentivar a los clientes desde la app.
              </p>
              <button
                type="button"
                onClick={() => {
                  setEditReward(null);
                  setShowForm(true);
                }}
                className="mt-1 h-9 px-4 rounded-xl bg-[var(--dash-gold)] text-[#09090b] text-xs font-semibold"
              >
                Crear primera recompensa
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredRewards.map((reward) => (
                <RewardCard
                  key={reward._id}
                  reward={reward}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onToggleActive={handleToggle}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "validator" && (
        <VoucherValidator
          onValidate={actions.validateVoucher}
          onClaim={actions.claimVoucher}
          onCancel={handleCancelVoucher}
          onSuccess={() => {
            void actions.fetchKpis();
            void actions.fetchRedemptions();
          }}
        />
      )}

      {activeTab === "history" && (
        <RedemptionsHistoryTable
          redemptions={redemptions}
          onCancelVoucher={handleCancelVoucher}
        />
      )}

      {showForm && (
        <RewardForm
          reward={editReward}
          onSave={handleSave}
          onClose={handleCloseForm}
        />
      )}
    </div>
  );
}
